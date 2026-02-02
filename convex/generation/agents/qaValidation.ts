// ==========================================================================
// QA VALIDATION AGENT
// Validates SOP quality and completeness
// ==========================================================================

import { Id } from "../../_generated/dataModel";

// ==========================================================================
// TYPES
// ==========================================================================

export interface QAValidationResult {
  checkResults: Array<{
    id: string;
    category: "structure" | "safety" | "content" | "compliance";
    description: string;
    passed: boolean;
    severity: "critical" | "major" | "minor";
    recommendation?: string;
  }>;
  passedCount: number;
  totalCount: number;
  criticalFailures: Array<{
    id: string;
    description: string;
    recommendation: string;
  }>;
  qualityScore: number;
  canPublish: boolean;
  recommendations: string[];
  tokensUsed: {
    input: number;
    output: number;
  };
}

interface SOPContent {
  title: string;
  purpose: string;
  scope: string;
  prerequisites: Array<{ item: string; category: string }>;
  ppe: Array<{ item: string; required: boolean }>;
  warnings: Array<{ type: string; message: string }>;
  steps: Array<{
    number: number;
    instruction: string;
    isSafetyCheckpoint: boolean;
    warnings?: string[];
    checkpoints?: string[];
  }>;
  emergencyProcedures: Array<{ condition: string; action: string }>;
  references: Array<{ id: string; source: string }>;
}

interface GenerationContext {
  sopId: Id<"sops">;
  task: {
    safetyTags: string[];
    isSafetyCritical: boolean;
  };
  asset: {
    hazardClasses: string[];
  };
  classification: {
    riskTier: string;
  };
}

// ==========================================================================
// VALIDATION RULES
// ==========================================================================

const VALIDATION_RULES = {
  // Structure checks
  structure: [
    {
      id: "title_present",
      description: "SOP has a clear title",
      severity: "major" as const,
      check: (content: SOPContent) => !!content.title && content.title.length > 5,
    },
    {
      id: "purpose_defined",
      description: "Purpose statement is defined",
      severity: "major" as const,
      check: (content: SOPContent) => !!content.purpose && content.purpose.length > 20,
    },
    {
      id: "scope_defined",
      description: "Scope is clearly defined",
      severity: "major" as const,
      check: (content: SOPContent) => !!content.scope && content.scope.length > 20,
    },
    {
      id: "steps_present",
      description: "Procedure steps are defined",
      severity: "critical" as const,
      check: (content: SOPContent) => content.steps && content.steps.length >= 3,
    },
    {
      id: "steps_numbered",
      description: "All steps are properly numbered",
      severity: "minor" as const,
      check: (content: SOPContent) =>
        content.steps.every((s, i) => s.number === i + 1 || s.number > 0),
    },
    {
      id: "steps_actionable",
      description: "Steps contain actionable instructions",
      severity: "major" as const,
      check: (content: SOPContent) =>
        content.steps.every((s) => s.instruction && s.instruction.length > 10),
    },
  ],

  // Safety checks
  safety: [
    {
      id: "ppe_specified",
      description: "Required PPE is specified",
      severity: "critical" as const,
      check: (content: SOPContent) => content.ppe && content.ppe.length > 0,
    },
    {
      id: "emergency_procedures",
      description: "Emergency procedures are defined",
      severity: "critical" as const,
      check: (content: SOPContent) =>
        content.emergencyProcedures && content.emergencyProcedures.length >= 2,
    },
    {
      id: "safety_checkpoints_for_loto",
      description: "LOTO procedures include safety checkpoints",
      severity: "critical" as const,
      check: (content: SOPContent, context: GenerationContext) => {
        if (!context.task.safetyTags.includes("lockout_tagout")) return true;
        return content.steps.some((s) => s.isSafetyCheckpoint);
      },
    },
    {
      id: "hazard_warnings_present",
      description: "Warnings present for identified hazards",
      severity: "critical" as const,
      check: (content: SOPContent, context: GenerationContext) => {
        if (context.asset.hazardClasses.length === 0) return true;
        return content.warnings && content.warnings.length > 0;
      },
    },
    {
      id: "high_risk_extra_checks",
      description: "HIGH risk SOPs have multiple safety checkpoints",
      severity: "critical" as const,
      check: (content: SOPContent, context: GenerationContext) => {
        if (context.classification.riskTier !== "HIGH") return true;
        const checkpointCount = content.steps.filter((s) => s.isSafetyCheckpoint).length;
        return checkpointCount >= 2;
      },
    },
  ],

  // Content quality checks
  content: [
    {
      id: "prerequisites_listed",
      description: "Prerequisites are specified",
      severity: "major" as const,
      check: (content: SOPContent) =>
        content.prerequisites && content.prerequisites.length > 0,
    },
    {
      id: "references_present",
      description: "References/sources are documented",
      severity: "minor" as const,
      check: (content: SOPContent) => content.references && content.references.length > 0,
    },
    {
      id: "no_duplicate_steps",
      description: "No duplicate step instructions",
      severity: "minor" as const,
      check: (content: SOPContent) => {
        const instructions = content.steps.map((s) => s.instruction.toLowerCase().trim());
        return new Set(instructions).size === instructions.length;
      },
    },
    {
      id: "reasonable_step_count",
      description: "Reasonable number of steps (5-30)",
      severity: "minor" as const,
      check: (content: SOPContent) =>
        content.steps.length >= 5 && content.steps.length <= 30,
    },
  ],

  // Compliance checks
  compliance: [
    {
      id: "electrical_hazard_ppe",
      description: "Electrical hazards require arc flash PPE",
      severity: "critical" as const,
      check: (content: SOPContent, context: GenerationContext) => {
        if (!context.asset.hazardClasses.includes("electrical")) return true;
        return content.ppe.some(
          (p) =>
            p.item.toLowerCase().includes("arc") ||
            p.item.toLowerCase().includes("electrical")
        );
      },
    },
    {
      id: "flammable_hazard_warning",
      description: "Flammable hazards have appropriate warnings",
      severity: "critical" as const,
      check: (content: SOPContent, context: GenerationContext) => {
        if (!context.asset.hazardClasses.includes("flammable")) return true;
        return (
          content.warnings.some(
            (w) =>
              w.message.toLowerCase().includes("flammable") ||
              w.message.toLowerCase().includes("ignition") ||
              w.message.toLowerCase().includes("fire")
          ) ||
          content.emergencyProcedures.some((e) =>
            e.condition.toLowerCase().includes("fire")
          )
        );
      },
    },
    {
      id: "confined_space_permit",
      description: "Confined space work references permit requirements",
      severity: "critical" as const,
      check: (content: SOPContent, context: GenerationContext) => {
        if (!context.task.safetyTags.includes("confined_space")) return true;
        return (
          content.prerequisites.some((p) =>
            p.item.toLowerCase().includes("permit")
          ) ||
          content.steps.some((s) =>
            s.instruction.toLowerCase().includes("permit")
          )
        );
      },
    },
  ],
};

// ==========================================================================
// AGENT IMPLEMENTATION
// ==========================================================================

export async function runQAValidationAgent(
  ctx: any,
  context: GenerationContext,
  content: SOPContent
): Promise<QAValidationResult> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  // Run deterministic validation rules
  const ruleResults = runValidationRules(content, context);

  // If no API key, return rule-based results
  if (!apiKey) {
    return finalizeResults(ruleResults, []);
  }

  // Run AI-based quality assessment
  try {
    const aiRecommendations = await runAIQualityCheck(content, context, apiKey);
    return finalizeResults(ruleResults, aiRecommendations.recommendations, aiRecommendations.tokensUsed);
  } catch (error) {
    console.error("AI QA check error:", error);
    return finalizeResults(ruleResults, []);
  }
}

// ==========================================================================
// RULE-BASED VALIDATION
// ==========================================================================

function runValidationRules(
  content: SOPContent,
  context: GenerationContext
): QAValidationResult["checkResults"] {
  const results: QAValidationResult["checkResults"] = [];

  for (const [category, rules] of Object.entries(VALIDATION_RULES)) {
    for (const rule of rules) {
      const passed = rule.check(content, context);
      results.push({
        id: rule.id,
        category: category as "structure" | "safety" | "content" | "compliance",
        description: rule.description,
        passed,
        severity: rule.severity,
        recommendation: passed
          ? undefined
          : getRecommendation(rule.id, content, context),
      });
    }
  }

  return results;
}

function getRecommendation(
  ruleId: string,
  content: SOPContent,
  context: GenerationContext
): string {
  const recommendations: Record<string, string> = {
    title_present: "Add a clear, descriptive title for the SOP",
    purpose_defined: "Add a purpose statement explaining why this procedure exists",
    scope_defined: "Define the scope: who, what, and where this procedure applies",
    steps_present: "Add detailed procedure steps (minimum 3 steps required)",
    steps_numbered: "Ensure all steps are sequentially numbered",
    steps_actionable: "Make each step clear and actionable with specific instructions",
    ppe_specified: "Specify required Personal Protective Equipment",
    emergency_procedures: "Add emergency procedures for fire, injury, and equipment-specific incidents",
    safety_checkpoints_for_loto:
      "Add safety checkpoints for energy isolation verification",
    hazard_warnings_present:
      "Add warnings for identified hazards: " + context.asset.hazardClasses.join(", "),
    high_risk_extra_checks:
      "HIGH risk procedures require at least 2 safety checkpoints",
    prerequisites_listed: "List prerequisites including certifications, tools, and conditions",
    references_present: "Add references to source documents (OEM manuals, regulations)",
    no_duplicate_steps: "Remove or consolidate duplicate step instructions",
    reasonable_step_count:
      content.steps.length < 5
        ? "Expand procedure with more detailed steps"
        : "Consider breaking into multiple procedures",
    electrical_hazard_ppe: "Add arc flash rated PPE requirement for electrical work",
    flammable_hazard_warning: "Add fire/ignition warnings for flammable material handling",
    confined_space_permit: "Add confined space permit requirements to prerequisites",
  };

  return recommendations[ruleId] || "Review and address this requirement";
}

// ==========================================================================
// AI-BASED QUALITY CHECK
// ==========================================================================

async function runAIQualityCheck(
  content: SOPContent,
  context: GenerationContext,
  apiKey: string
): Promise<{ recommendations: string[]; tokensUsed: { input: number; output: number } }> {
  const prompt = `You are a safety and quality expert reviewing a Standard Operating Procedure.

Review this SOP for quality, clarity, and completeness:

TITLE: ${content.title}
PURPOSE: ${content.purpose}
RISK TIER: ${context.classification.riskTier}
HAZARDS: ${context.asset.hazardClasses.join(", ") || "None"}
SAFETY CRITICAL: ${context.task.isSafetyCritical}

STEP COUNT: ${content.steps.length}
SAMPLE STEPS:
${content.steps.slice(0, 5).map((s) => `${s.number}. ${s.instruction}`).join("\n")}

PPE: ${content.ppe.map((p) => p.item).join(", ")}
WARNINGS: ${content.warnings.length}
EMERGENCY PROCEDURES: ${content.emergencyProcedures.length}

Provide 3-5 specific, actionable recommendations to improve this SOP.
Focus on safety, clarity, and completeness.

Respond with a JSON array of strings:
["recommendation 1", "recommendation 2", ...]

Respond ONLY with the JSON array.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 1000,
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error("AI quality check failed");
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
  const usage = data.usageMetadata || {};

  let recommendations: string[] = [];
  try {
    let jsonText = text.trim();
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }
    recommendations = JSON.parse(jsonText);
  } catch {
    recommendations = [];
  }

  return {
    recommendations,
    tokensUsed: {
      input: usage.promptTokenCount || 0,
      output: usage.candidatesTokenCount || 0,
    },
  };
}

// ==========================================================================
// FINALIZE RESULTS
// ==========================================================================

function finalizeResults(
  checkResults: QAValidationResult["checkResults"],
  aiRecommendations: string[],
  tokensUsed?: { input: number; output: number }
): QAValidationResult {
  const passedCount = checkResults.filter((r) => r.passed).length;
  const totalCount = checkResults.length;

  const criticalFailures = checkResults
    .filter((r) => !r.passed && r.severity === "critical")
    .map((r) => ({
      id: r.id,
      description: r.description,
      recommendation: r.recommendation || "Address this critical issue",
    }));

  // Calculate quality score
  let score = passedCount / totalCount;

  // Penalize critical failures heavily
  const criticalPenalty = criticalFailures.length * 0.15;
  score = Math.max(0, score - criticalPenalty);

  // Combine rule-based and AI recommendations
  const allRecommendations = [
    ...checkResults.filter((r) => !r.passed && r.recommendation).map((r) => r.recommendation!),
    ...aiRecommendations,
  ];

  return {
    checkResults,
    passedCount,
    totalCount,
    criticalFailures,
    qualityScore: Math.round(score * 100),
    canPublish: criticalFailures.length === 0 && score >= 0.7,
    recommendations: allRecommendations.slice(0, 10), // Limit to top 10
    tokensUsed: tokensUsed || { input: 0, output: 0 },
  };
}
