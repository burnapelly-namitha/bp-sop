// ==========================================================================
// REGULATORY MAPPING AGENT
// Maps applicable regulations and compliance requirements
// ==========================================================================

import { api } from "../../_generated/api";
import { Id } from "../../_generated/dataModel";
import { buildContextFromResults, formatCitations, type RAGResult } from "../rag";

// ==========================================================================
// TYPES
// ==========================================================================

export interface RegulatoryMappingResult {
  requirements: Array<{
    regulation: string;
    requirement: string;
    citation: string;
    mandatory: boolean;
    citationId?: string;
  }>;
  conflicts: Array<{
    description: string;
    regulations: string[];
    resolution?: string;
  }>;
  applicableStandards: string[];
  jurisdictionNotes: string[];
  citations: Array<{
    id: string;
    type: string;
    source: string;
    section?: string;
  }>;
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
  };
  asset: {
    name: string;
    equipmentClass: string;
    hazardClasses: string[];
  };
  task: {
    name: string;
    description: string;
    category: string;
    safetyTags: string[];
  };
}

// ==========================================================================
// REGULATORY KNOWLEDGE BASE
// Common regulations for fuel retail operations
// ==========================================================================

const REGULATORY_KNOWLEDGE = {
  flammable: [
    {
      regulation: "OSHA 29 CFR 1910.106",
      requirement: "Flammable liquid handling and storage requirements",
      mandatory: true,
    },
    {
      regulation: "NFPA 30",
      requirement: "Flammable and Combustible Liquids Code",
      mandatory: true,
    },
    {
      regulation: "NFPA 30A",
      requirement: "Code for Motor Fuel Dispensing Facilities",
      mandatory: true,
    },
  ],
  electrical: [
    {
      regulation: "OSHA 29 CFR 1910.147",
      requirement: "Control of Hazardous Energy (Lockout/Tagout)",
      mandatory: true,
    },
    {
      regulation: "NFPA 70E",
      requirement: "Electrical Safety in the Workplace",
      mandatory: true,
    },
    {
      regulation: "NEC Article 514",
      requirement: "Motor Fuel Dispensing Facilities electrical requirements",
      mandatory: true,
    },
  ],
  confined_space: [
    {
      regulation: "OSHA 29 CFR 1910.146",
      requirement: "Permit-Required Confined Spaces",
      mandatory: true,
    },
  ],
  underground_storage_tank: [
    {
      regulation: "EPA 40 CFR Part 280",
      requirement: "Underground Storage Tank regulations",
      mandatory: true,
    },
  ],
  hot_work: [
    {
      regulation: "OSHA 29 CFR 1910.252",
      requirement: "Welding, Cutting and Brazing requirements",
      mandatory: true,
    },
    {
      regulation: "NFPA 51B",
      requirement: "Fire Prevention During Welding and Hot Work",
      mandatory: true,
    },
  ],
};

// ==========================================================================
// AGENT IMPLEMENTATION
// ==========================================================================

export async function runRegulatoryMappingAgent(
  ctx: any,
  context: GenerationContext
): Promise<RegulatoryMappingResult> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  // 1. Query RAG for regulatory content
  const ragResults: RAGResult[] = await ctx.runAction(api.generation.rag.queryRegulations, {
    jurisdictions: context.site.jurisdictions,
    hazardClasses: context.asset.hazardClasses,
    taskDescription: `${context.task.name}: ${context.task.description}`,
    topK: 6,
  });

  // 2. Build context from RAG results
  const documentContext = buildContextFromResults(ragResults, 5000);
  const citations = formatCitations(ragResults);

  // 3. Get baseline regulatory requirements from knowledge base
  const baselineRequirements = getBaselineRequirements(context);

  // 4. If no API key, return baseline + RAG results
  if (!apiKey) {
    return createBaselineResult(context, baselineRequirements, citations);
  }

  // 5. Build prompt for Gemini
  const prompt = buildRegulatoryPrompt(context, documentContext, baselineRequirements);

  // 6. Call Gemini API
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 3000,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error("Gemini API error:", await response.text());
      return createBaselineResult(context, baselineRequirements, citations);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const usage = data.usageMetadata || {};

    // 7. Parse the response
    const result = parseRegulatoryResponse(text, citations, baselineRequirements);

    return {
      ...result,
      tokensUsed: {
        input: usage.promptTokenCount || 0,
        output: usage.candidatesTokenCount || 0,
      },
    };
  } catch (error) {
    console.error("Regulatory Mapping Agent error:", error);
    return createBaselineResult(context, baselineRequirements, citations);
  }
}

// ==========================================================================
// BASELINE REQUIREMENTS
// ==========================================================================

function getBaselineRequirements(context: GenerationContext): Array<{
  regulation: string;
  requirement: string;
  mandatory: boolean;
}> {
  const requirements: Array<{
    regulation: string;
    requirement: string;
    mandatory: boolean;
  }> = [];

  // Add requirements based on hazard classes
  for (const hazardClass of context.asset.hazardClasses) {
    const classReqs = REGULATORY_KNOWLEDGE[hazardClass as keyof typeof REGULATORY_KNOWLEDGE];
    if (classReqs) {
      requirements.push(...classReqs);
    }
  }

  // Add requirements based on safety tags
  for (const tag of context.task.safetyTags) {
    if (tag === "lockout_tagout") {
      requirements.push({
        regulation: "OSHA 29 CFR 1910.147",
        requirement: "Lockout/Tagout procedures must be followed",
        mandatory: true,
      });
    }
    if (tag === "hot_work" && !requirements.some(r => r.regulation.includes("1910.252"))) {
      requirements.push(...(REGULATORY_KNOWLEDGE.hot_work || []));
    }
    if (tag === "confined_space" && !requirements.some(r => r.regulation.includes("1910.146"))) {
      requirements.push(...(REGULATORY_KNOWLEDGE.confined_space || []));
    }
  }

  // Add equipment-specific requirements
  if (context.asset.equipmentClass === "underground_storage_tank") {
    requirements.push(...(REGULATORY_KNOWLEDGE.underground_storage_tank || []));
  }

  // Deduplicate
  const seen = new Set<string>();
  return requirements.filter(req => {
    if (seen.has(req.regulation)) return false;
    seen.add(req.regulation);
    return true;
  });
}

// ==========================================================================
// PROMPT BUILDING
// ==========================================================================

function buildRegulatoryPrompt(
  context: GenerationContext,
  documentContext: string,
  baselineRequirements: Array<{ regulation: string; requirement: string; mandatory: boolean }>
): string {
  return `You are a regulatory compliance expert for fuel retail and industrial operations.

TASK: Identify all applicable regulations and compliance requirements for the following task.

SITE INFORMATION:
- Site: ${context.site.name} (${context.site.code})
- Jurisdictions: ${context.site.jurisdictions.join(", ")}
- Climate Zone: ${context.site.climateZone}

EQUIPMENT INFORMATION:
- Equipment: ${context.asset.name}
- Class: ${context.asset.equipmentClass}
- Hazard Classes: ${context.asset.hazardClasses.join(", ") || "None specified"}

TASK INFORMATION:
- Task: ${context.task.name}
- Description: ${context.task.description}
- Category: ${context.task.category}
- Safety Tags: ${context.task.safetyTags.join(", ") || "None"}

KNOWN APPLICABLE REGULATIONS:
${baselineRequirements.map(r => `- ${r.regulation}: ${r.requirement}`).join("\n")}

REGULATORY DOCUMENTATION CONTEXT:
${documentContext || "No additional regulatory documents found in system."}

REQUIREMENTS:
1. Confirm which baseline regulations apply
2. Identify any additional regulations from the documentation
3. Note any state/local jurisdiction-specific requirements
4. Identify potential conflicts between federal and state regulations
5. List applicable industry standards (NFPA, API, UL, etc.)

OUTPUT FORMAT (JSON):
{
  "requirements": [
    {
      "regulation": "OSHA 29 CFR 1910.xxx",
      "requirement": "Specific requirement description",
      "citation": "Specific section or paragraph",
      "mandatory": true,
      "citationId": "ref-1"
    }
  ],
  "conflicts": [
    {
      "description": "Description of conflict",
      "regulations": ["Federal reg", "State reg"],
      "resolution": "How to resolve - typically follow more stringent"
    }
  ],
  "applicableStandards": ["NFPA 30A", "API RP 1604"],
  "jurisdictionNotes": ["Any jurisdiction-specific notes"]
}

Respond ONLY with valid JSON, no markdown code blocks.`;
}

// ==========================================================================
// RESPONSE PARSING
// ==========================================================================

function parseRegulatoryResponse(
  text: string,
  citations: Array<{ id: string; type: string; source: string; section?: string }>,
  baselineRequirements: Array<{ regulation: string; requirement: string; mandatory: boolean }>
): RegulatoryMappingResult {
  try {
    let jsonText = text.trim();
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    const parsed = JSON.parse(jsonText);

    return {
      requirements: (parsed.requirements || []).map((req: any) => ({
        regulation: req.regulation || "",
        requirement: req.requirement || "",
        citation: req.citation || "",
        mandatory: req.mandatory !== false,
        citationId: req.citationId,
      })),
      conflicts: parsed.conflicts || [],
      applicableStandards: parsed.applicableStandards || [],
      jurisdictionNotes: parsed.jurisdictionNotes || [],
      citations,
      tokensUsed: { input: 0, output: 0 },
    };
  } catch (error) {
    console.error("Failed to parse regulatory response:", error);
    // Return baseline requirements on parse failure
    return createBaselineResult({ site: { jurisdictions: [] } } as unknown as GenerationContext, baselineRequirements, citations);
  }
}

// ==========================================================================
// FALLBACK
// ==========================================================================

function createBaselineResult(
  context: GenerationContext,
  baselineRequirements: Array<{ regulation: string; requirement: string; mandatory: boolean }>,
  citations: Array<{ id: string; type: string; source: string; section?: string }>
): RegulatoryMappingResult {
  return {
    requirements: baselineRequirements.map(req => ({
      ...req,
      citation: "See regulation for full requirements",
    })),
    conflicts: [],
    applicableStandards: ["NFPA 30A", "API RP 1604"],
    jurisdictionNotes: context.site?.jurisdictions?.length > 0
      ? [`Check ${context.site.jurisdictions.join(", ")} specific requirements`]
      : [],
    citations,
    tokensUsed: { input: 0, output: 0 },
  };
}
