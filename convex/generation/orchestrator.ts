"use node";

import { action } from "../_generated/server";
import { v } from "convex/values";
import { internal, api } from "../_generated/api";
import { Id } from "../_generated/dataModel";

// Import AI Agents
import { runOEMExtractionAgent } from "./agents/oemExtraction";
import { runRegulatoryMappingAgent } from "./agents/regulatoryMapping";
import { runContextualizationAgent } from "./agents/contextualization";
import { runDraftGenerationAgent } from "./agents/draftGeneration";
import { runQAValidationAgent } from "./agents/qaValidation";

// ==========================================================================
// TYPES
// ==========================================================================

interface GenerationContext {
  sopId: Id<"sops">;
  site: {
    id: string;
    name: string;
    code: string;
    climateZone: string;
    jurisdictions: string[];
    operationalProfile: {
      throughputTier: string;
      operatingHours: string;
    };
  };
  asset: {
    id: string;
    name: string;
    equipmentClass: string;
    manufacturer: string;
    model: string;
    hazardClasses: string[];
    criticalityTier: string;
  };
  task: {
    id: string;
    name: string;
    description: string;
    category: string;
    safetyTags: string[];
    isSafetyCritical: boolean;
    requiredCertifications: string[];
  };
  classification: {
    riskTier: string;
    workflowTemplate: string;
    rationale: string;
  };
}

// ==========================================================================
// MAIN ORCHESTRATOR
// ==========================================================================

/**
 * Generate a complete SOP from site, asset, and task inputs
 */
export const generateSOP = action({
  args: {
    siteId: v.id("sites"),
    assetId: v.id("assets"),
    taskTemplateId: v.id("taskTemplates"),
    requestedBy: v.string(),
  },
  handler: async (ctx, args): Promise<{ sopId: Id<"sops">; status: string }> => {
    const startTime = Date.now();

    // 1. FETCH INPUT DATA
    const [site, asset, task] = await Promise.all([
      ctx.runQuery(api.sites.get, { id: args.siteId }),
      ctx.runQuery(api.assets.get, { id: args.assetId }),
      ctx.runQuery(api.taskTemplates.get, { id: args.taskTemplateId }),
    ]);

    if (!site || !asset || !task) {
      throw new Error("Site, asset, or task not found");
    }

    // 2. CLASSIFY SAFETY RISK
    const classification = classifySafetyRisk(asset, task, site);

    // 3. GENERATE SOP NUMBER
    const sopNumber = generateSOPNumber(site, asset, task);

    // 4. CREATE SOP RECORD
    const sopId = await ctx.runMutation(api.sops.create, {
      sopNumber,
      siteId: args.siteId,
      assetId: args.assetId,
      taskTemplateId: args.taskTemplateId,
      riskTier: classification.riskTier as "HIGH" | "MEDIUM" | "LOW",
      workflowTemplate: classification.workflowTemplate,
      isSafetyCritical: classification.riskTier === "HIGH",
      generatedBy: args.requestedBy,
    });

    // 5. CREATE GENERATION JOB
    const jobId = await ctx.runMutation(internal.generation.jobs.createJob, {
      sopId,
      siteId: args.siteId,
      assetId: args.assetId,
      taskTemplateId: args.taskTemplateId,
      createdBy: args.requestedBy,
    });

    // 6. BUILD CONTEXT
    const generationContext: GenerationContext = {
      sopId,
      site: {
        id: site._id,
        name: site.name,
        code: site.code,
        climateZone: site.climateZone,
        jurisdictions: site.jurisdictions,
        operationalProfile: site.operationalProfile,
      },
      asset: {
        id: asset._id,
        name: asset.name,
        equipmentClass: asset.equipmentClass,
        manufacturer: asset.manufacturer,
        model: asset.model,
        hazardClasses: asset.hazardClasses,
        criticalityTier: asset.criticalityTier,
      },
      task: {
        id: task._id,
        name: task.name,
        description: task.description,
        category: task.category,
        safetyTags: task.safetyTags,
        isSafetyCritical: task.isSafetyCritical,
        requiredCertifications: task.requiredCertifications || [],
      },
      classification,
    };

    // 7. RUN AGENT PIPELINE
    try {
      // Log classification decision
      await ctx.runMutation(internal.aiDecisionLogs.create, {
        sopId,
        agentName: "classification",
        agentVersion: "1.0.0",
        decisionType: "safety_classification",
        decision: classification.riskTier,
        rationale: classification.rationale,
        confidence: 1.0,
        evidenceIds: [],
        evidenceSummary: `Equipment: ${asset.equipmentClass}, Hazards: ${asset.hazardClasses.join(", ")}, Safety Tags: ${task.safetyTags.join(", ")}`,
        requiresHumanValidation: false,
        modelId: "rules-engine",
        promptVersion: "1.0.0",
      });

      // Agent 1: OEM Extraction
      await updateAgentProgress(ctx, jobId, "oem_extraction", "running");
      const oemResults = await runOEMExtractionAgent(ctx, generationContext);
      await updateAgentProgress(ctx, jobId, "oem_extraction", "complete");

      // Agent 2: Regulatory Mapping
      await updateAgentProgress(ctx, jobId, "regulatory_mapping", "running");
      const regResults = await runRegulatoryMappingAgent(ctx, generationContext);
      await updateAgentProgress(ctx, jobId, "regulatory_mapping", "complete");

      // Agent 3: Contextualization
      await updateAgentProgress(ctx, jobId, "contextualization", "running");
      const contextResults = await runContextualizationAgent(ctx, generationContext, oemResults, regResults);
      await updateAgentProgress(ctx, jobId, "contextualization", "complete");

      // Agent 4: Draft Generation
      await updateAgentProgress(ctx, jobId, "draft_generation", "running");
      const draftResult = await runDraftGenerationAgent(
        ctx,
        generationContext,
        oemResults,
        regResults,
        contextResults
      );
      const sopContent = draftResult.content;
      await updateAgentProgress(ctx, jobId, "draft_generation", "complete");

      // Agent 5: QA Validation
      await updateAgentProgress(ctx, jobId, "qa_validation", "running");
      const qaResults = await runQAValidationAgent(ctx, generationContext, sopContent);
      await updateAgentProgress(ctx, jobId, "qa_validation", "complete");

      // 8. UPDATE SOP WITH CONTENT
      await ctx.runMutation(internal.sops.updateContent, {
        id: sopId,
        content: sopContent,
      });

      // 9. SET INITIAL STATUS BASED ON WORKFLOW
      let initialStatus: "draft" | "safety_review" | "sme_review" = "draft";
      if (classification.riskTier === "HIGH") {
        initialStatus = "safety_review";
        // Create review workflow
        await ctx.runMutation(api.reviews.createWorkflow, {
          sopId,
          workflowTemplate: "safety_critical",
        });
      } else if (classification.riskTier === "MEDIUM") {
        initialStatus = "sme_review";
        await ctx.runMutation(api.reviews.createWorkflow, {
          sopId,
          workflowTemplate: "standard",
        });
      }

      await ctx.runMutation(api.sops.updateStatus, {
        id: sopId,
        status: initialStatus,
      });

      // 10. COMPLETE JOB
      await ctx.runMutation(internal.generation.jobs.completeJob, {
        jobId,
        sopId,
        duration: Date.now() - startTime,
      });

      // 11. LOG AUDIT EVENT
      await ctx.runMutation(api.audit.log, {
        eventType: "sop_generated",
        resourceType: "sop",
        resourceId: sopId,
        actorId: args.requestedBy,
        action: `Generated SOP ${sopNumber}`,
        metadata: {
          riskTier: classification.riskTier,
          duration: Date.now() - startTime,
          qaResults: {
            passed: qaResults.passedCount,
            total: qaResults.totalCount,
          },
        },
      });

      return { sopId, status: "success" };
    } catch (error) {
      // Handle generation failure
      await ctx.runMutation(api.sops.updateStatus, {
        id: sopId,
        status: "generation_failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });

      await ctx.runMutation(internal.generation.jobs.failJob, {
        jobId,
        error: error instanceof Error ? error.message : "Unknown error",
      });

      throw error;
    }
  },
});

// ==========================================================================
// HELPER FUNCTIONS
// ==========================================================================

function classifySafetyRisk(asset: any, task: any, site: any) {
  // Simplified classification logic
  let riskTier = "LOW";
  let workflowTemplate = "expedited";
  const rationales: string[] = [];

  // Check hazard classes
  const highRiskHazards = ["flammable", "electrical", "high_voltage", "confined_space"];
  if (asset.hazardClasses.some((h: string) => highRiskHazards.includes(h))) {
    riskTier = "HIGH";
    workflowTemplate = "safety_critical";
    rationales.push(`High-risk hazard classes: ${asset.hazardClasses.join(", ")}`);
  }

  // Check safety tags
  const highRiskTags = ["lockout_tagout", "confined_space", "hot_work", "arc_flash"];
  if (task.safetyTags.some((t: string) => highRiskTags.includes(t))) {
    riskTier = "HIGH";
    workflowTemplate = "safety_critical";
    rationales.push(`Safety-critical task tags: ${task.safetyTags.join(", ")}`);
  }

  // Check if task is marked safety critical
  if (task.isSafetyCritical) {
    riskTier = "HIGH";
    workflowTemplate = "safety_critical";
    rationales.push("Task explicitly marked as safety-critical");
  }

  // Medium risk for critical assets without high-risk indicators
  if (riskTier === "LOW" && asset.criticalityTier === "critical") {
    riskTier = "MEDIUM";
    workflowTemplate = "standard";
    rationales.push("Critical asset without high-risk indicators");
  }

  if (rationales.length === 0) {
    rationales.push("No specific high-risk indicators identified");
  }

  return {
    riskTier,
    workflowTemplate,
    rationale: rationales.join("; "),
  };
}

function generateSOPNumber(site: any, asset: any, task: any): string {
  const stateCode = site.location.state;
  const siteCode = site.code.split("-")[1] || site.code;
  const equipmentCode = asset.equipmentClass.substring(0, 2).toUpperCase();
  const taskCode = task.category.substring(0, 4).toUpperCase();
  const timestamp = Date.now().toString().slice(-4);

  return `SOP-${stateCode}-${siteCode}-${equipmentCode}-${taskCode}-${timestamp}`;
}

async function updateAgentProgress(
  ctx: any,
  jobId: Id<"generationJobs">,
  agentName: string,
  status: "running" | "complete"
) {
  await ctx.runMutation(internal.generation.jobs.updateProgress, {
    jobId,
    agentName,
    status,
  });
}

