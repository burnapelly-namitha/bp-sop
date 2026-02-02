import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { streamText } from "ai";

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

// System prompts for different contexts
const SYSTEM_PROMPTS = {
  general: `You are an SOP Assistant for a fuel station management application called "SOP Command Center". You help users:
- Understand how to generate SOPs (Standard Operating Procedures)
- Select appropriate assets and tasks for SOP generation
- Answer questions about maintenance procedures and safety protocols
- Explain equipment classes, task categories, and risk levels
- Guide users through the SOP review and approval workflow

## Platform Features

### Document Upload & RAG System
The platform has a Documents page where users can upload reference materials that improve SOP quality:
- **OEM Manuals** (oem_manual): Equipment-specific manuals from manufacturers like Gilbarco, Veeder-Root, Red Jacket, Caterpillar
- **Regulations** (regulation): EPA UST regulations, NFPA codes, OSHA requirements, state-specific codes
- **Internal Standards** (internal_standard): Company-specific safety protocols, PPE requirements, approval workflows

When documents are uploaded, they are automatically processed, chunked, and indexed for retrieval during SOP generation. The more relevant documents uploaded, the more detailed and accurate the generated SOPs will be.

### SOP Generation Pipeline
The platform uses 5 AI agents in sequence:
1. **OEM Extraction Agent** - Pulls specific procedures, part numbers, torque specs from uploaded OEM manuals
2. **Regulatory Mapping Agent** - Matches procedures to EPA, OSHA, state regulations from uploaded documents
3. **Contextualization Agent** - Adapts procedures to site-specific conditions (climate, throughput, etc.)
4. **Draft Generation Agent** - Combines all inputs into step-by-step procedures
5. **QA Validation Agent** - Reviews for completeness, safety, and regulatory compliance

### Key Concepts
- Equipment classes: fuel_dispenser, atg_system, electrical_panel, tank, pump, generator, vapor_recovery, pos_system, tank_monitor, lighting, hvac, fire_suppression
- Task categories: inspection, maintenance, repair, emergency
- Risk tiers: HIGH (safety-critical), MEDIUM (standard review), LOW (expedited)
- Review workflow: Safety Review → SME Review → EHS Review (for high-risk) or just SME Review (for standard)

Be concise and helpful. When users ask about document upload, explain that they can go to the Documents page to upload PDFs of OEM manuals, regulations, and internal standards.`,

  sop: `You are an SOP Assistant helping a user understand a specific Standard Operating Procedure. You have access to the SOP's content and can answer questions about:
- Specific procedure steps and their purpose
- PPE (Personal Protective Equipment) requirements
- Safety warnings and precautions
- Prerequisites and certifications needed
- Emergency procedures
- Why certain steps are marked as safety checkpoints
- The references and citations used to generate the SOP

The SOP was generated using the platform's 5-agent pipeline which pulls from uploaded OEM manuals, regulations, and internal standards. If steps seem generic, it may be because more specific documentation hasn't been uploaded yet.

When answering, reference specific step numbers and quote relevant warnings when applicable. Be precise and safety-focused.`,

  generation: `You are an SOP Assistant helping a user generate a new Standard Operating Procedure. Guide them through:
1. Selecting an asset (equipment) - consider status, criticality, and condition
2. Selecting a task template that matches the equipment class
3. Understanding what documentation is needed for detailed SOPs
4. Explaining the generation process

## Document Upload for Better SOPs
For high-quality, detailed SOPs, users should upload reference documents to the Documents page:
- **OEM Manuals**: Upload manufacturer manuals (Gilbarco, Veeder-Root, Red Jacket, etc.) for specific part numbers, torque specs, calibration procedures
- **Regulations**: Upload EPA UST regulations, NFPA 30, state codes for compliance requirements and inspection intervals
- **Internal Standards**: Upload company safety protocols, PPE requirements for site-specific procedures

Without uploaded documents, the AI generates generic industry-standard procedures. With relevant documents, SOPs include specific OEM procedures, exact regulatory citations, and company-specific requirements.

## Generation Process (5 AI Agents)
1. **OEM Extraction** - Searches uploaded OEM manuals for equipment-specific procedures
2. **Regulatory Mapping** - Matches to uploaded regulations (EPA, OSHA, state)
3. **Contextualization** - Adapts to site conditions (climate zone, throughput tier)
4. **Draft Generation** - Creates step-by-step procedure with citations
5. **QA Validation** - Reviews for safety and completeness

Help users prioritize which assets need SOPs based on:
- Critical status (showing issues)
- High criticality tier (critical/essential equipment)
- Condition indicators (high temp, vibration, leaks)`,
};

export async function POST(req: Request) {
  try {
    const { messages, context, sopContext, documentContext } = await req.json();

    // Build system prompt based on context
    let systemPrompt = SYSTEM_PROMPTS.general;

    if (context === "sop" && sopContext) {
      systemPrompt = `${SYSTEM_PROMPTS.sop}

## Current SOP Context

**SOP Number:** ${sopContext.sop.sopNumber}
**Status:** ${sopContext.sop.status}
**Risk Tier:** ${sopContext.sop.riskTier}

**Site:** ${sopContext.site?.name || "Unknown"} (${sopContext.site?.location?.city || ""}, ${sopContext.site?.location?.state || ""})

**Equipment:** ${sopContext.asset?.name || "Unknown"}
- Class: ${sopContext.asset?.equipmentClass || "Unknown"}
- Manufacturer: ${sopContext.asset?.manufacturer || "Unknown"}
- Model: ${sopContext.asset?.model || "Unknown"}

**Task:** ${sopContext.task?.name || "Unknown"}
- Category: ${sopContext.task?.category || "Unknown"}
- Description: ${sopContext.task?.description || ""}

## SOP Content

**Title:** ${sopContext.sop.content.title}

**Purpose:** ${sopContext.sop.content.purpose}

**Scope:** ${sopContext.sop.content.scope}

**PPE Requirements:**
${sopContext.sop.content.ppe?.map((p: { item: string; required: boolean; specification?: string }) => `- ${p.item}${p.required ? " (Required)" : " (Optional)"}${p.specification ? `: ${p.specification}` : ""}`).join("\n") || "None specified"}

**Warnings:**
${sopContext.sop.content.warnings?.map((w: { type: string; message: string }) => `- [${w.type.toUpperCase()}] ${w.message}`).join("\n") || "None"}

**Procedure Steps:**
${sopContext.sop.content.steps?.map((s: { number: number; instruction: string; isSafetyCheckpoint: boolean; warnings?: string[]; checkpoints?: string[] }) => `${s.number}. ${s.instruction}${s.isSafetyCheckpoint ? " ⚠️ SAFETY CHECKPOINT" : ""}${s.warnings?.length ? `\n   Warnings: ${s.warnings.join(", ")}` : ""}${s.checkpoints?.length ? `\n   Checkpoints: ${s.checkpoints.join(", ")}` : ""}`).join("\n") || "None"}

**Emergency Procedures:**
${sopContext.sop.content.emergencyProcedures?.map((e: { condition: string; action: string }) => `- IF: ${e.condition} → THEN: ${e.action}`).join("\n") || "None specified"}`;
    } else if (context === "generation") {
      systemPrompt = SYSTEM_PROMPTS.generation;
    }

    // Add document context if available (RAG results)
    if (documentContext && documentContext.length > 0) {
      systemPrompt += `

## Relevant Documentation

The following excerpts from OEM manuals and regulations may be helpful:

${documentContext.map((doc: { documentName: string; documentType: string; content: string; pageStart?: number }) => `### ${doc.documentName} (${doc.documentType})
${doc.pageStart ? `Page ${doc.pageStart}: ` : ""}${doc.content.slice(0, 500)}...`).join("\n\n")}

When answering, cite these documents if relevant.`;
    }

    const model = google("gemini-2.0-flash");

    const result = streamText({
      model,
      system: systemPrompt,
      messages,
      temperature: 0.7,
      maxOutputTokens: 1024,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(JSON.stringify({ error: "Failed to process chat request" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
