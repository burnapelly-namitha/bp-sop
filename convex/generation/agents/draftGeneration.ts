// ==========================================================================
// DRAFT GENERATION AGENT
// Creates the complete SOP draft from all inputs
// ==========================================================================

import { Id } from "../../_generated/dataModel";
import type { OEMExtractionResult } from "./oemExtraction";
import type { RegulatoryMappingResult } from "./regulatoryMapping";
import type { ContextualizationResult } from "./contextualization";

// ==========================================================================
// TYPES
// ==========================================================================

export interface DraftGenerationResult {
  content: SOPContent;
  tokensUsed: {
    input: number;
    output: number;
  };
}

interface SOPContent {
  title: string;
  purpose: string;
  scope: string;
  prerequisites: Array<{
    item: string;
    category: "certification" | "tool" | "condition" | "material";
  }>;
  ppe: Array<{
    item: string;
    required: boolean;
    specification?: string;
  }>;
  warnings: Array<{
    type: "danger" | "warning" | "caution";
    message: string;
    citationId?: string;
  }>;
  steps: Array<{
    number: number;
    instruction: string;
    warnings?: string[];
    citationIds?: string[];
    isSafetyCheckpoint: boolean;
    checkpoints?: string[];
    notes?: string[];
  }>;
  emergencyProcedures: Array<{
    condition: string;
    action: string;
  }>;
  references: Array<{
    id: string;
    type: string;
    source: string;
    section?: string;
  }>;
  revisionHistory: Array<{
    version: number;
    date: string;
    author: string;
    changes: string;
  }>;
}

interface GenerationContext {
  sopId: Id<"sops">;
  site: {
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
    name: string;
    equipmentClass: string;
    manufacturer: string;
    model: string;
    hazardClasses: string[];
    criticalityTier: string;
  };
  task: {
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
  };
}

// ==========================================================================
// AGENT IMPLEMENTATION
// ==========================================================================

export async function runDraftGenerationAgent(
  ctx: any,
  context: GenerationContext,
  oemResults: OEMExtractionResult,
  regResults: RegulatoryMappingResult,
  contextResults: ContextualizationResult
): Promise<DraftGenerationResult> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const now = new Date().toISOString().split("T")[0];

  // If no API key, create SOP from structured inputs
  if (!apiKey) {
    return {
      content: createSOPFromInputs(context, oemResults, regResults, contextResults, now),
      tokensUsed: { input: 0, output: 0 },
    };
  }

  // Build comprehensive prompt
  const prompt = buildDraftPrompt(context, oemResults, regResults, contextResults);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 8000,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error("Gemini API error:", await response.text());
      return {
        content: createSOPFromInputs(context, oemResults, regResults, contextResults, now),
        tokensUsed: { input: 0, output: 0 },
      };
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const usage = data.usageMetadata || {};

    const content = parseSOPResponse(text, context, oemResults, regResults, contextResults, now);

    return {
      content,
      tokensUsed: {
        input: usage.promptTokenCount || 0,
        output: usage.candidatesTokenCount || 0,
      },
    };
  } catch (error) {
    console.error("Draft Generation Agent error:", error);
    return {
      content: createSOPFromInputs(context, oemResults, regResults, contextResults, now),
      tokensUsed: { input: 0, output: 0 },
    };
  }
}

// ==========================================================================
// PROMPT BUILDING
// ==========================================================================

function buildDraftPrompt(
  context: GenerationContext,
  oemResults: OEMExtractionResult,
  regResults: RegulatoryMappingResult,
  contextResults: ContextualizationResult
): string {
  return `You are an expert SOP writer creating a comprehensive Standard Operating Procedure.

TASK INFORMATION:
- Task: ${context.task.name}
- Description: ${context.task.description}
- Category: ${context.task.category}
- Risk Tier: ${context.classification.riskTier}
- Safety Critical: ${context.task.isSafetyCritical}
- Required Certifications: ${context.task.requiredCertifications.join(", ") || "None specified"}

SITE CONTEXT:
- Site: ${context.site.name} (${context.site.code})
- Climate: ${context.site.climateZone}
- Throughput: ${context.site.operationalProfile.throughputTier}
- Jurisdictions: ${context.site.jurisdictions.join(", ")}

EQUIPMENT:
- Name: ${context.asset.name}
- Class: ${context.asset.equipmentClass}
- Manufacturer: ${context.asset.manufacturer}
- Model: ${context.asset.model}
- Hazard Classes: ${context.asset.hazardClasses.join(", ") || "None"}
- Criticality: ${context.asset.criticalityTier}

OEM EXTRACTED STEPS:
${oemResults.steps.map((s, i) => `${i + 1}. ${s.instruction}${s.warnings ? ` [Warnings: ${s.warnings.join("; ")}]` : ""}`).join("\n") || "No OEM steps available"}

OEM WARNINGS:
${oemResults.warnings.map(w => `- [${w.type.toUpperCase()}] ${w.message}`).join("\n") || "None"}

OEM PPE: ${oemResults.ppe.join(", ") || "Standard PPE"}
OEM TOOLS: ${oemResults.tools.join(", ") || "Basic hand tools"}

REGULATORY REQUIREMENTS:
${regResults.requirements.map(r => `- ${r.regulation}: ${r.requirement}`).join("\n") || "Standard compliance"}

SITE ADAPTATIONS:
${contextResults.adaptations.map(a => `- ${a.adapted} (${a.rationale})`).join("\n") || "None"}

SITE WARNINGS:
${contextResults.siteSpecificWarnings.map(w => `- [${w.type}] ${w.message}`).join("\n") || "None"}

SCHEDULING: ${contextResults.schedulingRecommendations.join("; ") || "Standard scheduling"}
STAFF REQUIRED: ${contextResults.resourceRequirements.minimumStaff}
ESTIMATED DURATION: ${contextResults.resourceRequirements.estimatedDuration}

CREATE A COMPLETE SOP with the following structure (respond in JSON):
{
  "title": "Clear descriptive title",
  "purpose": "Why this procedure exists (1-2 sentences)",
  "scope": "Who/what/where this applies to",
  "prerequisites": [
    {"item": "Prerequisite", "category": "certification|tool|condition|material"}
  ],
  "ppe": [
    {"item": "PPE item", "required": true, "specification": "optional spec"}
  ],
  "warnings": [
    {"type": "danger|warning|caution", "message": "Warning text"}
  ],
  "steps": [
    {
      "number": 1,
      "instruction": "Clear actionable instruction",
      "isSafetyCheckpoint": false,
      "warnings": ["step-specific warnings"],
      "checkpoints": ["verification items for safety checkpoints"],
      "notes": ["helpful notes"]
    }
  ],
  "emergencyProcedures": [
    {"condition": "Emergency type", "action": "What to do"}
  ]
}

REQUIREMENTS:
1. Steps must be clear, concise, and actionable
2. Mark LOTO, energy isolation, and verification steps as safety checkpoints
3. Include all OEM warnings prominently
4. Add site-specific adaptations where appropriate
5. Number steps sequentially
6. For HIGH risk procedures, add extra verification checkpoints
7. Emergency procedures must cover fire, injury, and equipment-specific emergencies

Respond ONLY with valid JSON.`;
}

// ==========================================================================
// RESPONSE PARSING
// ==========================================================================

function parseSOPResponse(
  text: string,
  context: GenerationContext,
  oemResults: OEMExtractionResult,
  regResults: RegulatoryMappingResult,
  contextResults: ContextualizationResult,
  date: string
): SOPContent {
  try {
    let jsonText = text.trim();
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    const parsed = JSON.parse(jsonText);

    // Merge all citations
    const allCitations = [
      ...oemResults.citations,
      ...regResults.citations,
    ];

    return {
      title: parsed.title || `${context.task.name} - ${context.asset.name}`,
      purpose: parsed.purpose || `Procedure for ${context.task.name.toLowerCase()} on ${context.asset.name}.`,
      scope: parsed.scope || `Applies to qualified personnel at ${context.site.name}.`,
      prerequisites: parsed.prerequisites || [],
      ppe: parsed.ppe || oemResults.ppe.map(p => ({ item: p, required: true })),
      warnings: parsed.warnings || oemResults.warnings,
      steps: (parsed.steps || []).map((s: any, i: number) => ({
        number: s.number || i + 1,
        instruction: s.instruction,
        warnings: s.warnings,
        citationIds: s.citationIds,
        isSafetyCheckpoint: s.isSafetyCheckpoint || false,
        checkpoints: s.checkpoints,
        notes: s.notes,
      })),
      emergencyProcedures: parsed.emergencyProcedures || getDefaultEmergencyProcedures(context),
      references: allCitations.length > 0 ? allCitations : getDefaultReferences(context),
      revisionHistory: [{
        version: 1,
        date,
        author: "AI Generation System",
        changes: "Initial AI-generated draft",
      }],
    };
  } catch (error) {
    console.error("Failed to parse SOP response:", error);
    return createSOPFromInputs(context, oemResults, regResults, contextResults, date);
  }
}

// ==========================================================================
// FALLBACK SOP CREATION
// ==========================================================================

function createSOPFromInputs(
  context: GenerationContext,
  oemResults: OEMExtractionResult,
  regResults: RegulatoryMappingResult,
  contextResults: ContextualizationResult,
  date: string
): SOPContent {
  // Build steps from OEM results
  const steps: SOPContent["steps"] = [];
  let stepNum = 1;

  // Pre-work steps
  steps.push({
    number: stepNum++,
    instruction: "Review this SOP completely before beginning work",
    isSafetyCheckpoint: false,
  });

  steps.push({
    number: stepNum++,
    instruction: "Gather all required tools and PPE",
    isSafetyCheckpoint: false,
  });

  steps.push({
    number: stepNum++,
    instruction: "Notify area personnel of planned work",
    isSafetyCheckpoint: false,
  });

  // LOTO if required
  if (context.task.safetyTags.includes("lockout_tagout")) {
    steps.push({
      number: stepNum++,
      instruction: "SAFETY CHECKPOINT: Perform Lockout/Tagout per site LOTO procedure",
      warnings: ["Energy isolation required before proceeding"],
      isSafetyCheckpoint: true,
      checkpoints: ["All energy sources identified", "Locks and tags applied", "Zero energy verification complete"],
    });
  }

  // OEM steps
  for (const oemStep of oemResults.steps) {
    steps.push({
      number: stepNum++,
      instruction: oemStep.instruction,
      warnings: oemStep.warnings,
      citationIds: oemStep.citationId ? [oemStep.citationId] : [],
      isSafetyCheckpoint: false,
      notes: oemStep.notes,
    });
  }

  // Site adaptations
  for (const adapt of contextResults.adaptations) {
    if (adapt.type === "climate" || adapt.type === "equipment") {
      steps.push({
        number: stepNum++,
        instruction: adapt.adapted,
        notes: [adapt.rationale],
        isSafetyCheckpoint: false,
      });
    }
  }

  // Completion steps
  steps.push({
    number: stepNum++,
    instruction: "Verify equipment operation after completion",
    isSafetyCheckpoint: true,
    checkpoints: ["Functional test passed", "No abnormal sounds or vibrations", "No leaks detected"],
  });

  if (context.task.safetyTags.includes("lockout_tagout")) {
    steps.push({
      number: stepNum++,
      instruction: "Remove lockout/tagout devices following site procedure",
      isSafetyCheckpoint: true,
    });
  }

  steps.push({
    number: stepNum++,
    instruction: "Document work completed in maintenance log",
    isSafetyCheckpoint: false,
  });

  // Build warnings
  const warnings: SOPContent["warnings"] = [];

  if (context.classification.riskTier === "HIGH") {
    warnings.push({
      type: "danger",
      message: "This is a safety-critical procedure. All safety checkpoints must be verified before proceeding.",
    });
  }

  for (const oemWarning of oemResults.warnings) {
    warnings.push(oemWarning);
  }

  for (const siteWarning of contextResults.siteSpecificWarnings) {
    warnings.push({
      type: siteWarning.type === "note" ? "caution" : siteWarning.type as "warning" | "caution",
      message: `${siteWarning.message} (${siteWarning.reason})`,
    });
  }

  // Build prerequisites
  const prerequisites: SOPContent["prerequisites"] = [
    { item: "Qualified technician certification", category: "certification" },
    { item: "Appropriate tools per OEM manual", category: "tool" },
    { item: "Work area secured", category: "condition" },
  ];

  for (const cert of context.task.requiredCertifications) {
    prerequisites.push({ item: cert, category: "certification" });
  }

  for (const tool of oemResults.tools) {
    prerequisites.push({ item: tool, category: "tool" });
  }

  // Build PPE
  const ppe: SOPContent["ppe"] = [
    { item: "Safety glasses", required: true },
    { item: "Work gloves", required: true },
  ];

  for (const ppeItem of oemResults.ppe) {
    if (!ppe.some(p => p.item.toLowerCase() === ppeItem.toLowerCase())) {
      ppe.push({ item: ppeItem, required: true });
    }
  }

  if (context.asset.hazardClasses.includes("electrical")) {
    ppe.push({ item: "Arc flash rated PPE", required: true, specification: "Category 2 minimum" });
  }

  if (context.asset.hazardClasses.includes("flammable")) {
    ppe.push({ item: "Flame-resistant clothing", required: true });
  }

  return {
    title: `${context.task.name} - ${context.asset.name}`,
    purpose: `This procedure provides step-by-step instructions for performing ${context.task.name.toLowerCase()} on ${context.asset.name} at ${context.site.name}.`,
    scope: `This SOP applies to qualified personnel performing ${context.task.category} tasks on ${context.asset.equipmentClass} equipment at ${context.site.code}.`,
    prerequisites,
    ppe,
    warnings,
    steps,
    emergencyProcedures: getDefaultEmergencyProcedures(context),
    references: [
      ...oemResults.citations,
      ...regResults.citations,
      ...getDefaultReferences(context),
    ],
    revisionHistory: [{
      version: 1,
      date,
      author: "AI Generation System",
      changes: "Initial AI-generated draft",
    }],
  };
}

// ==========================================================================
// HELPERS
// ==========================================================================

function getDefaultEmergencyProcedures(context: GenerationContext): SOPContent["emergencyProcedures"] {
  const procedures = [
    {
      condition: "Fire or explosion",
      action: "Evacuate immediately, activate fire alarm, call emergency services (911)",
    },
    {
      condition: "Injury",
      action: "Stop work, provide first aid, report to supervisor immediately",
    },
  ];

  if (context.asset.hazardClasses.includes("flammable")) {
    procedures.push({
      condition: "Fuel leak detected",
      action: "Stop work, evacuate area, do not operate electrical equipment, notify supervisor",
    });
  }

  if (context.asset.hazardClasses.includes("electrical")) {
    procedures.push({
      condition: "Electrical shock",
      action: "Do not touch victim, disconnect power if safe, call emergency services",
    });
  }

  return procedures;
}

function getDefaultReferences(context: GenerationContext): SOPContent["references"] {
  return [
    {
      id: "oem-manual",
      type: "oem",
      source: `${context.asset.manufacturer} ${context.asset.model} Service Manual`,
      section: "Maintenance Procedures",
    },
    {
      id: "site-safety",
      type: "site_procedure",
      source: `${context.site.code} Site Safety Manual`,
    },
  ];
}
