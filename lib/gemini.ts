import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, embed } from "ai";

// Initialize Gemini client
const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

// Configuration thresholds (can be overridden)
export const DEFAULT_CONFIG = {
  autoApproveConfidence: 0.85,
  humanReviewThreshold: 0.6,
  negotiationFloorPct: 0.6,
  escalateAmountThreshold: 500000,
  maxAutoNegotiateAmount: 1000000,
  criticalDaysThreshold: 7,
};

// Types for grounded documents
export interface GroundedDoc {
  docId: string;
  filename: string;
  snippet: string;
  page?: number;
  url?: string;
}

// Types for similar CO summaries
export interface SimilarCOSummary {
  id: string;
  amount: number;
  days?: number;
  outcome: string;
  similarity_score: number;
}

// Evidence citation type
export interface EvidenceCitation {
  docId: string;
  page?: number | null;
  snippet: string;
  char_range?: [number, number];
  clause_identifier?: string;
}

// Reason bullet type
export interface ReasonBullet {
  text: string;
  evidence: EvidenceCitation[];
  type: "contract_clause" | "arithmetic" | "similar_co" | "pricing_issue" | "schedule_effect" | "other";
}

// Missing information type
export interface MissingInfo {
  field: string;
  why: string;
  suggested_request: string;
}

// Full assessment result (strict JSON schema from rules)
export interface AssessmentResult {
  coId: string;
  decision: "APPROVE" | "APPROVE_MODIFIED" | "PARTIAL_REJECT" | "REJECT" | "REQUEST_INFO";
  validity: "VALID" | "PARTIALLY_VALID" | "INVALID";
  confidence: number;
  recommended_amount: number | null;
  recommended_days: number | null;
  negotiation_target: number | null;
  reason_bullets: ReasonBullet[];
  similar_cos_used: Array<{ id: string; similarity_score: number; outcome: string }>;
  missing_information: MissingInfo[];
  audit: {
    model: string;
    promptId: string;
    timestamp: string;
    promptSummary: string;
  };
  requires_human_review: boolean;
  escalate: boolean;
  arithmetic_discrepancy: boolean;
}

// Input for CO assessment
export interface CORecord {
  id: string;
  projectId: string;
  contractor: string;
  amountRequested: number;
  requestedDays?: number;
  scopeText: string;
  attachments?: string[];
}

// System prompt incorporating all rules
const SYSTEM_PROMPT = `You are a construction Change Order Analyst. 

CRITICAL RULES:
1. USE ONLY the provided grounded_docs[] and similar_co_summaries[]. 
2. ALL factual claims MUST have citations to grounded_docs (docId + snippet).
3. Recompute any arithmetic. If mismatch found, set arithmetic_discrepancy:true with computed_value and claimed_value.
4. Return EXACTLY the JSON schema provided. If you cannot, return {"error":"INSUFFICIENT_DATA","missing":[...]}
5. If confidence < ${DEFAULT_CONFIG.humanReviewThreshold}, set requires_human_review:true and do NOT recommend auto actions.
6. NEVER invent clause numbers or make legal claims without a document citation.
7. If no citation exists for a claim, label it UNSUPPORTED and reduce confidence.

CONFIDENCE SCORING (compute as weighted score 0.0-1.0):
- Evidence presence: 40% (each required evidence bullet present → more weight)
- Numeric verification: 20% (no arithmetic discrepancies)
- Similarity corroboration: 15% (support from historical COs with same outcome)
- Clause clarity: 15% (direct contract clause citation that exactly addresses issue)
- Ambiguity penalty: up to -0.3 (if contradictory sources exist)

DECISION RULES:
- APPROVE: Clear support, no issues, confidence >= 0.8
- APPROVE_MODIFIED: Valid but needs adjustment (compute negotiation_target using historical median, floor=${DEFAULT_CONFIG.negotiationFloorPct * 100}% of requested)
- PARTIAL_REJECT: Some line items invalid
- REJECT: Invalid submission or contract violation
- REQUEST_INFO: Missing critical information

ESCALATION:
- If amountRequested >= $${DEFAULT_CONFIG.escalateAmountThreshold.toLocaleString()}, set escalate:true
- If similar to historical REJECT with similarity >= 0.78, bias toward REJECT/PARTIAL_REJECT`;

/**
 * Generate a comprehensive CO assessment following all rules
 */
export async function assessChangeOrder(
  coRecord: CORecord,
  groundedDocs: GroundedDoc[],
  similarCOs: SimilarCOSummary[],
  config = DEFAULT_CONFIG
): Promise<AssessmentResult> {
  const model = google("gemini-2.0-flash");

  const prompt = `${SYSTEM_PROMPT}

## INPUT DATA

### Change Order Record:
${JSON.stringify(coRecord, null, 2)}

### Grounded Documents (cite these for ALL claims):
${groundedDocs.length > 0 ? JSON.stringify(groundedDocs, null, 2) : "No grounded documents provided - mark all claims as UNSUPPORTED and set requires_human_review:true"}

### Similar Historical Change Orders:
${similarCOs.length > 0 ? JSON.stringify(similarCOs, null, 2) : "No similar COs available for comparison"}

### Policy Configuration:
${JSON.stringify(config, null, 2)}

## REQUIRED OUTPUT

Return EXACTLY this JSON schema (no markdown, no explanation):
{
  "coId": "${coRecord.id}",
  "decision": "APPROVE|APPROVE_MODIFIED|PARTIAL_REJECT|REJECT|REQUEST_INFO",
  "validity": "VALID|PARTIALLY_VALID|INVALID",
  "confidence": <number 0.0-1.0>,
  "recommended_amount": <number or null>,
  "recommended_days": <number or null>,
  "negotiation_target": <number or null if recommending negotiation>,
  "reason_bullets": [
    {
      "text": "<specific reason>",
      "evidence": [{"docId":"<from grounded_docs>", "page": <number or null>, "snippet":"<exact quote max 250 chars>"}],
      "type": "contract_clause|arithmetic|similar_co|pricing_issue|schedule_effect|other"
    }
  ],
  "similar_cos_used": [{"id":"<co id>", "similarity_score":<number>, "outcome":"<what happened>"}],
  "missing_information": [{"field":"<what's missing>", "why":"<why needed>", "suggested_request":"<what to ask for>"}],
  "audit": {
    "model": "gemini-2.0-flash",
    "promptId": "assessment-v2",
    "timestamp": "${new Date().toISOString()}",
    "promptSummary": "<brief description of confidence calculation>"
  },
  "requires_human_review": <true if confidence < ${config.humanReviewThreshold} or critical issues>,
  "escalate": <true if amount >= ${config.escalateAmountThreshold}>,
  "arithmetic_discrepancy": <true if any numeric mismatches found>
}

IMPORTANT: 
- Provide at least 2 reason_bullets with evidence
- If grounded_docs is empty, set confidence to max 0.4 and requires_human_review:true
- Include missing_information for anything needed but not provided`;

  const { text } = await generateText({
    model,
    prompt,
  });

  try {
    let jsonText = text.trim();
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }
    
    const result = JSON.parse(jsonText) as AssessmentResult;
    
    // Post-check: Validate required fields
    validateAssessmentResult(result, coRecord, config);
    
    return result;
  } catch (error) {
    console.error("Failed to parse assessment result:", text);
    
    // Return a safe fallback that requires human review
    return createFallbackResult(coRecord, "Failed to parse Gemini response");
  }
}

/**
 * Validate assessment result and apply post-checks
 */
function validateAssessmentResult(
  result: AssessmentResult,
  coRecord: CORecord,
  config: typeof DEFAULT_CONFIG
): void {
  // Post-check 1: Verify confidence gating
  if (result.confidence < config.humanReviewThreshold && !result.requires_human_review) {
    result.requires_human_review = true;
  }

  // Post-check 2: Verify escalation threshold
  if (coRecord.amountRequested >= config.escalateAmountThreshold && !result.escalate) {
    result.escalate = true;
  }

  // Post-check 3: Ensure reason_bullets have evidence
  for (const bullet of result.reason_bullets) {
    if (!bullet.evidence || bullet.evidence.length === 0) {
      result.confidence = Math.min(result.confidence, 0.5);
      result.requires_human_review = true;
    }
  }

  // Post-check 4: Validate negotiation target if recommending modification
  if (result.decision === "APPROVE_MODIFIED" && result.negotiation_target === null) {
    result.negotiation_target = Math.round(
      coRecord.amountRequested * (1 - (1 - config.negotiationFloorPct) / 2)
    );
  }

  // Post-check 5: Ensure audit is complete
  if (!result.audit.timestamp) {
    result.audit.timestamp = new Date().toISOString();
  }
  if (!result.audit.model) {
    result.audit.model = "gemini-2.0-flash";
  }
}

/**
 * Create a fallback result when processing fails
 */
function createFallbackResult(coRecord: CORecord, error: string): AssessmentResult {
  return {
    coId: coRecord.id,
    decision: "REQUEST_INFO",
    validity: "PARTIALLY_VALID",
    confidence: 0,
    recommended_amount: null,
    recommended_days: null,
    negotiation_target: null,
    reason_bullets: [
      {
        text: `Processing error: ${error}`,
        evidence: [],
        type: "other",
      },
    ],
    similar_cos_used: [],
    missing_information: [
      {
        field: "processing",
        why: "Automated processing failed",
        suggested_request: "Manual review required",
      },
    ],
    audit: {
      model: "gemini-2.0-flash",
      promptId: "assessment-v2-fallback",
      timestamp: new Date().toISOString(),
      promptSummary: "Fallback due to processing error",
    },
    requires_human_review: true,
    escalate: coRecord.amountRequested >= DEFAULT_CONFIG.escalateAmountThreshold,
    arithmetic_discrepancy: false,
  };
}

/**
 * Generate an embedding for similarity search
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const model = google.textEmbeddingModel("text-embedding-004");

  const { embedding } = await embed({
    model,
    value: text,
  });

  return embedding;
}

/**
 * Compute cosine similarity between two vectors
 */
export function computeCosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have the same length");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Find similar change orders based on embedding similarity
 */
export function findSimilarCOs(
  targetEmbedding: number[],
  allCOs: Array<{
    _id: string;
    coNumber: string;
    embedding?: number[];
    recommendedDecision?: string;
    amountRequested: number;
    requestedDays?: number;
  }>,
  topN: number = 5
): SimilarCOSummary[] {
  const withSimilarity = allCOs
    .filter((co) => co.embedding && co.embedding.length > 0)
    .map((co) => ({
      id: co.coNumber,
      amount: co.amountRequested,
      days: co.requestedDays,
      outcome: co.recommendedDecision || "pending",
      similarity_score: computeCosineSimilarity(targetEmbedding, co.embedding!),
    }))
    .sort((a, b) => b.similarity_score - a.similarity_score);

  return withSimilarity.slice(0, topN);
}

/**
 * Create grounded docs from scope text (demo helper)
 */
export function createDemoGroundedDocs(scopeText: string, coNumber: string): GroundedDoc[] {
  // For demo, create pseudo-grounded docs from the scope text
  const lines = scopeText.split("\n").filter((l) => l.trim());
  
  return [
    {
      docId: `${coNumber}-scope`,
      filename: `${coNumber}_scope.txt`,
      snippet: scopeText.slice(0, 500),
      page: 1,
    },
    {
      docId: "contract-general-conditions",
      filename: "General_Conditions.pdf",
      snippet: "Section 7.2: Change orders shall include detailed cost breakdown with unit prices...",
      page: 45,
    },
    {
      docId: "contract-changes-clause",
      filename: "Contract_Terms.pdf",
      snippet: "Clause 12.3: Owner may approve, modify, or reject change order requests within 30 days...",
      page: 28,
    },
  ];
}

/**
 * Map assessment result to Convex update format
 */
export function mapAssessmentToConvexUpdate(result: AssessmentResult) {
  // Map decision to recommendedDecision enum
  const decisionMap: Record<string, "APPROVE" | "APPROVE_MOD" | "PARTIAL_REJECT" | "REJECT"> = {
    "APPROVE": "APPROVE",
    "APPROVE_MODIFIED": "APPROVE_MOD",
    "PARTIAL_REJECT": "PARTIAL_REJECT",
    "REJECT": "REJECT",
    "REQUEST_INFO": "REJECT", // Map to reject for now, requires review
  };

  // Map to commercial risk based on confidence and escalation
  let commercialRisk: "low" | "medium" | "high" = "medium";
  if (result.escalate || result.confidence < 0.5) {
    commercialRisk = "high";
  } else if (result.confidence >= 0.8) {
    commercialRisk = "low";
  }

  // Map schedule impact
  let scheduleImpact: "none" | "non-critical" | "critical" = "none";
  if (result.recommended_days && result.recommended_days > 0) {
    scheduleImpact = result.recommended_days > 14 ? "critical" : "non-critical";
  }

  // Map validity
  const validityMap: Record<string, "VALID" | "PARTIALLY_VALID" | "INVALID"> = {
    "VALID": "VALID",
    "PARTIALLY_VALID": "PARTIALLY_VALID",
    "INVALID": "INVALID",
  };

  return {
    recommendedDecision: decisionMap[result.decision] || "REJECT",
    recommendedAmount: result.recommended_amount ?? undefined, // Convert null to undefined
    recommendedDays: result.recommended_days ?? undefined,
    confidence: result.confidence,
    reasonBullets: result.reason_bullets.map((b) => b.text),
    commercialRisk,
    scheduleImpact,
    evidenceRefs: result.reason_bullets.flatMap((b) =>
      b.evidence.map((e) => ({
        docId: e.docId,
        snippet: e.snippet,
        page: e.page ?? undefined,
      }))
    ),
    // New assessment fields
    validity: validityMap[result.validity] || "PARTIALLY_VALID",
    requiresHumanReview: result.requires_human_review,
    escalate: result.escalate,
    arithmeticDiscrepancy: result.arithmetic_discrepancy,
    negotiationTarget: result.negotiation_target ?? undefined,
  };
}
