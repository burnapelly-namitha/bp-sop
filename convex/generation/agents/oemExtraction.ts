// ==========================================================================
// OEM EXTRACTION AGENT
// Extracts relevant procedures from OEM manuals for a given task
// ==========================================================================

import { api } from "../../_generated/api";
import { Id } from "../../_generated/dataModel";
import { buildContextFromResults, formatCitations, type RAGResult } from "../rag";

// ==========================================================================
// TYPES
// ==========================================================================

export interface OEMExtractionResult {
  steps: Array<{
    instruction: string;
    confidence: number;
    citationId?: string;
    warnings?: string[];
    notes?: string[];
  }>;
  warnings: Array<{
    type: "danger" | "warning" | "caution";
    message: string;
    citationId?: string;
  }>;
  ppe: string[];
  tools: string[];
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
  };
  asset: {
    name: string;
    equipmentClass: string;
    manufacturer: string;
    model: string;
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
// AGENT IMPLEMENTATION
// ==========================================================================

export async function runOEMExtractionAgent(
  ctx: any,
  context: GenerationContext
): Promise<OEMExtractionResult> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  // 1. Query RAG for relevant OEM content
  const ragResults: RAGResult[] = await ctx.runAction(api.generation.rag.queryOEMContent, {
    equipmentClass: context.asset.equipmentClass,
    manufacturer: context.asset.manufacturer,
    taskDescription: `${context.task.name}: ${context.task.description}`,
    topK: 8,
  });

  // 2. Build context from RAG results
  const documentContext = buildContextFromResults(ragResults, 6000);
  const citations = formatCitations(ragResults);

  // 3. If no API key or no documents, return basic extraction
  if (!apiKey || ragResults.length === 0) {
    return createFallbackResult(context, citations);
  }

  // 4. Build the prompt for Gemini
  const prompt = buildOEMExtractionPrompt(context, documentContext);

  // 5. Call Gemini API
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 4096,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error("Gemini API error:", await response.text());
      return createFallbackResult(context, citations);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const usage = data.usageMetadata || {};

    // 6. Parse the response
    const result = parseOEMResponse(text, citations);

    return {
      ...result,
      tokensUsed: {
        input: usage.promptTokenCount || 0,
        output: usage.candidatesTokenCount || 0,
      },
    };
  } catch (error) {
    console.error("OEM Extraction Agent error:", error);
    return createFallbackResult(context, citations);
  }
}

// ==========================================================================
// PROMPT BUILDING
// ==========================================================================

function buildOEMExtractionPrompt(
  context: GenerationContext,
  documentContext: string
): string {
  return `You are an expert technical writer extracting maintenance procedures from OEM documentation.

TASK: Extract relevant procedure steps for the following task from the provided OEM documentation.

EQUIPMENT INFORMATION:
- Equipment: ${context.asset.name}
- Class: ${context.asset.equipmentClass}
- Manufacturer: ${context.asset.manufacturer}
- Model: ${context.asset.model}
- Hazard Classes: ${context.asset.hazardClasses.join(", ") || "None specified"}

TASK INFORMATION:
- Task Name: ${context.task.name}
- Description: ${context.task.description}
- Category: ${context.task.category}
- Safety Tags: ${context.task.safetyTags.join(", ") || "None"}

OEM DOCUMENTATION CONTEXT:
${documentContext}

EXTRACTION REQUIREMENTS:
1. Extract step-by-step instructions that are directly relevant to this task
2. Identify any safety warnings (DANGER, WARNING, CAUTION)
3. List required PPE mentioned in the documentation
4. List required tools mentioned in the documentation
5. Assign confidence levels (0.0-1.0) based on how directly the source applies

OUTPUT FORMAT (JSON):
{
  "steps": [
    {
      "instruction": "Clear, actionable instruction text",
      "confidence": 0.9,
      "citationId": "ref-1",
      "warnings": ["Any step-specific warnings"],
      "notes": ["Any helpful notes"]
    }
  ],
  "warnings": [
    {
      "type": "danger|warning|caution",
      "message": "Warning message from documentation",
      "citationId": "ref-1"
    }
  ],
  "ppe": ["List of PPE items"],
  "tools": ["List of required tools"]
}

IMPORTANT:
- Only include steps directly supported by the documentation
- If documentation is insufficient, indicate lower confidence
- Preserve exact wording for safety warnings from OEM docs
- Use citationIds to reference source documents

Respond ONLY with valid JSON, no markdown code blocks.`;
}

// ==========================================================================
// RESPONSE PARSING
// ==========================================================================

function parseOEMResponse(
  text: string,
  citations: Array<{ id: string; type: string; source: string; section?: string }>
): OEMExtractionResult {
  try {
    // Clean the response
    let jsonText = text.trim();
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    const parsed = JSON.parse(jsonText);

    return {
      steps: (parsed.steps || []).map((step: any) => ({
        instruction: step.instruction || "",
        confidence: typeof step.confidence === "number" ? step.confidence : 0.7,
        citationId: step.citationId,
        warnings: step.warnings,
        notes: step.notes,
      })),
      warnings: (parsed.warnings || []).map((warning: any) => ({
        type: warning.type || "warning",
        message: warning.message || "",
        citationId: warning.citationId,
      })),
      ppe: parsed.ppe || [],
      tools: parsed.tools || [],
      citations,
      tokensUsed: { input: 0, output: 0 },
    };
  } catch (error) {
    console.error("Failed to parse OEM response:", error);
    return {
      steps: [],
      warnings: [],
      ppe: [],
      tools: [],
      citations,
      tokensUsed: { input: 0, output: 0 },
    };
  }
}

// ==========================================================================
// FALLBACK
// ==========================================================================

function createFallbackResult(
  context: GenerationContext,
  citations: Array<{ id: string; type: string; source: string; section?: string }>
): OEMExtractionResult {
  // Generate basic steps based on context when no documents available
  const steps = [
    {
      instruction: `Review ${context.asset.manufacturer} ${context.asset.model} service manual before proceeding`,
      confidence: 0.5,
      notes: ["OEM documentation not available in system"],
    },
    {
      instruction: `Ensure ${context.asset.name} is in safe operating condition`,
      confidence: 0.6,
    },
    {
      instruction: "Verify all safety interlocks are functioning properly",
      confidence: 0.6,
    },
  ];

  const warnings: OEMExtractionResult["warnings"] = [];

  // Add warnings based on hazard classes
  if (context.asset.hazardClasses.includes("flammable")) {
    warnings.push({
      type: "danger",
      message: "Flammable materials present. Eliminate all ignition sources.",
    });
  }

  if (context.asset.hazardClasses.includes("electrical")) {
    warnings.push({
      type: "danger",
      message: "Electrical hazard. Ensure proper lockout/tagout before servicing.",
    });
  }

  // Default PPE based on equipment class
  const ppe = ["Safety glasses", "Work gloves"];
  if (context.asset.hazardClasses.includes("flammable")) {
    ppe.push("Flame-resistant clothing");
  }
  if (context.asset.hazardClasses.includes("electrical")) {
    ppe.push("Arc-flash rated PPE");
  }

  return {
    steps,
    warnings,
    ppe,
    tools: ["Basic hand tools per OEM specifications"],
    citations,
    tokensUsed: { input: 0, output: 0 },
  };
}
