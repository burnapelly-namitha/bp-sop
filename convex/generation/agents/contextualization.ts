// ==========================================================================
// CONTEXTUALIZATION AGENT
// Adapts procedures to site-specific context
// ==========================================================================

import { api } from "../../_generated/api";
import { Id } from "../../_generated/dataModel";
import { buildContextFromResults, type RAGResult } from "../rag";

// ==========================================================================
// TYPES
// ==========================================================================

export interface ContextualizationResult {
  adaptations: Array<{
    type: "climate" | "throughput" | "staffing" | "equipment" | "regulatory" | "other";
    original?: string;
    adapted: string;
    rationale: string;
  }>;
  siteSpecificWarnings: Array<{
    type: "warning" | "caution" | "note";
    message: string;
    reason: string;
  }>;
  schedulingRecommendations: string[];
  resourceRequirements: {
    minimumStaff: number;
    estimatedDuration: string;
    specialEquipment: string[];
  };
  tokensUsed: {
    input: number;
    output: number;
  };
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
    hazardClasses: string[];
    criticalityTier: string;
  };
  task: {
    name: string;
    description: string;
    category: string;
    safetyTags: string[];
    isSafetyCritical: boolean;
  };
  classification: {
    riskTier: string;
  };
}

// ==========================================================================
// CLIMATE ADAPTATIONS
// ==========================================================================

const CLIMATE_ADAPTATIONS: Record<string, Array<{
  condition: string;
  adaptation: string;
  type: ContextualizationResult["adaptations"][0]["type"];
}>> = {
  humid_subtropical: [
    {
      condition: "High humidity",
      adaptation: "Check for moisture buildup on electrical components before energizing",
      type: "climate",
    },
    {
      condition: "High humidity",
      adaptation: "Allow additional time for adhesives and sealants to cure",
      type: "climate",
    },
    {
      condition: "Heat exposure",
      adaptation: "Schedule outdoor work for early morning or evening to avoid peak heat",
      type: "climate",
    },
  ],
  arid: [
    {
      condition: "Low humidity",
      adaptation: "Use anti-static precautions - dry conditions increase static discharge risk",
      type: "climate",
    },
    {
      condition: "Dust",
      adaptation: "Cover sensitive components to prevent dust contamination",
      type: "climate",
    },
    {
      condition: "Temperature extremes",
      adaptation: "Allow equipment to reach ambient temperature before calibration",
      type: "climate",
    },
  ],
  continental: [
    {
      condition: "Cold weather",
      adaptation: "Ensure lubricants and fluids are appropriate for temperature range",
      type: "climate",
    },
    {
      condition: "Temperature swings",
      adaptation: "Check for thermal expansion/contraction effects on connections",
      type: "climate",
    },
  ],
  coastal: [
    {
      condition: "Salt air corrosion",
      adaptation: "Inspect for corrosion on exposed metal components",
      type: "climate",
    },
    {
      condition: "High humidity",
      adaptation: "Apply corrosion inhibitor to exposed metal surfaces after work",
      type: "climate",
    },
  ],
};

// ==========================================================================
// AGENT IMPLEMENTATION
// ==========================================================================

export async function runContextualizationAgent(
  ctx: any,
  context: GenerationContext,
  oemResults: any,
  regResults: any
): Promise<ContextualizationResult> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  // 1. Query for site-specific procedures
  const ragResults: RAGResult[] = await ctx.runAction(api.generation.rag.querySiteProcedures, {
    siteCode: context.site.code,
    taskCategory: context.task.category,
    topK: 3,
  });

  const siteContext = buildContextFromResults(ragResults, 2000);

  // 2. Get baseline adaptations
  const baselineAdaptations = getClimateAdaptations(context);

  // 3. If no API key, return baseline
  if (!apiKey) {
    return createBaselineResult(context, baselineAdaptations);
  }

  // 4. Build prompt
  const prompt = buildContextualizationPrompt(context, oemResults, regResults, siteContext);

  // 5. Call Gemini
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
            maxOutputTokens: 2500,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error("Gemini API error:", await response.text());
      return createBaselineResult(context, baselineAdaptations);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const usage = data.usageMetadata || {};

    const result = parseContextualizationResponse(text, baselineAdaptations);

    return {
      ...result,
      tokensUsed: {
        input: usage.promptTokenCount || 0,
        output: usage.candidatesTokenCount || 0,
      },
    };
  } catch (error) {
    console.error("Contextualization Agent error:", error);
    return createBaselineResult(context, baselineAdaptations);
  }
}

// ==========================================================================
// HELPER FUNCTIONS
// ==========================================================================

function getClimateAdaptations(context: GenerationContext): ContextualizationResult["adaptations"] {
  const adaptations: ContextualizationResult["adaptations"] = [];

  const climateAdapts = CLIMATE_ADAPTATIONS[context.site.climateZone];
  if (climateAdapts) {
    for (const adapt of climateAdapts) {
      adaptations.push({
        type: adapt.type,
        adapted: adapt.adaptation,
        rationale: `Site climate zone (${context.site.climateZone}): ${adapt.condition}`,
      });
    }
  }

  // Throughput adaptations
  if (context.site.operationalProfile.throughputTier === "high") {
    adaptations.push({
      type: "throughput",
      adapted: "Coordinate with site manager to minimize customer impact during work",
      rationale: "High-throughput site requires careful scheduling",
    });
  }

  // Equipment criticality
  if (context.asset.criticalityTier === "critical") {
    adaptations.push({
      type: "equipment",
      adapted: "Have backup equipment or contingency plan ready before starting work",
      rationale: "Critical equipment - minimize downtime",
    });
  }

  return adaptations;
}

function buildContextualizationPrompt(
  context: GenerationContext,
  oemResults: any,
  regResults: any,
  siteContext: string
): string {
  return `You are an operations expert adapting maintenance procedures for specific site conditions.

SITE INFORMATION:
- Site: ${context.site.name} (${context.site.code})
- Climate Zone: ${context.site.climateZone}
- Throughput: ${context.site.operationalProfile.throughputTier}
- Operating Hours: ${context.site.operationalProfile.operatingHours}
- Jurisdictions: ${context.site.jurisdictions.join(", ")}

EQUIPMENT:
- ${context.asset.name} (${context.asset.equipmentClass})
- Criticality: ${context.asset.criticalityTier}
- Hazards: ${context.asset.hazardClasses.join(", ") || "None"}

TASK:
- ${context.task.name}: ${context.task.description}
- Category: ${context.task.category}
- Risk Tier: ${context.classification.riskTier}
- Safety Critical: ${context.task.isSafetyCritical}

OEM STEPS EXTRACTED: ${oemResults.steps?.length || 0}
REGULATORY REQUIREMENTS: ${regResults.requirements?.length || 0}

SITE-SPECIFIC PROCEDURES:
${siteContext || "No site-specific procedures found."}

TASK: Identify site-specific adaptations needed for this procedure.

Consider:
1. Climate/weather impacts on the work
2. Site throughput and scheduling constraints
3. Local staffing and resource requirements
4. Equipment-specific considerations
5. Any site-specific policies or practices

OUTPUT FORMAT (JSON):
{
  "adaptations": [
    {
      "type": "climate|throughput|staffing|equipment|regulatory|other",
      "original": "Original procedure step if adapting one",
      "adapted": "Site-adapted procedure or additional consideration",
      "rationale": "Why this adaptation is needed"
    }
  ],
  "siteSpecificWarnings": [
    {
      "type": "warning|caution|note",
      "message": "Warning message",
      "reason": "Why this warning applies to this site"
    }
  ],
  "schedulingRecommendations": ["Best times/conditions to perform this work"],
  "resourceRequirements": {
    "minimumStaff": 1,
    "estimatedDuration": "2-3 hours",
    "specialEquipment": ["Any special equipment needed"]
  }
}

Respond ONLY with valid JSON.`;
}

function parseContextualizationResponse(
  text: string,
  baselineAdaptations: ContextualizationResult["adaptations"]
): ContextualizationResult {
  try {
    let jsonText = text.trim();
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    const parsed = JSON.parse(jsonText);

    // Merge baseline with AI-generated
    const allAdaptations = [...baselineAdaptations];
    if (parsed.adaptations) {
      for (const adapt of parsed.adaptations) {
        if (!allAdaptations.some(a => a.adapted === adapt.adapted)) {
          allAdaptations.push(adapt);
        }
      }
    }

    return {
      adaptations: allAdaptations,
      siteSpecificWarnings: parsed.siteSpecificWarnings || [],
      schedulingRecommendations: parsed.schedulingRecommendations || [],
      resourceRequirements: parsed.resourceRequirements || {
        minimumStaff: 1,
        estimatedDuration: "1-2 hours",
        specialEquipment: [],
      },
      tokensUsed: { input: 0, output: 0 },
    };
  } catch (error) {
    console.error("Failed to parse contextualization response:", error);
    return createBaselineResult({} as GenerationContext, baselineAdaptations);
  }
}

function createBaselineResult(
  context: GenerationContext,
  adaptations: ContextualizationResult["adaptations"]
): ContextualizationResult {
  return {
    adaptations,
    siteSpecificWarnings: [],
    schedulingRecommendations: [
      "Schedule during low-traffic periods when possible",
      "Check weather forecast before outdoor work",
    ],
    resourceRequirements: {
      minimumStaff: context?.task?.isSafetyCritical ? 2 : 1,
      estimatedDuration: "1-2 hours",
      specialEquipment: [],
    },
    tokensUsed: { input: 0, output: 0 },
  };
}
