"use node";

import { action, internalAction } from "../_generated/server";
import { v } from "convex/values";
import { api, internal } from "../_generated/api";
import { Id, Doc } from "../_generated/dataModel";

// ==========================================================================
// TYPES
// ==========================================================================

export interface RAGResult {
  chunkId: string;
  documentId: string;
  documentName: string;
  documentType: string;
  content: string;
  sectionTitle?: string;
  similarityScore: number;
  keywords: string[];
}

export interface RAGQueryOptions {
  query: string;
  documentTypes?: string[];
  equipmentClasses?: string[];
  topK?: number;
  minScore?: number;
}

// ==========================================================================
// RAG QUERY ACTIONS
// ==========================================================================

/**
 * Query document chunks using semantic similarity
 */
export const queryDocuments = action({
  args: {
    query: v.string(),
    documentTypes: v.optional(v.array(v.string())),
    equipmentClasses: v.optional(v.array(v.string())),
    topK: v.optional(v.number()),
    minScore: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<RAGResult[]> => {
    const topK = args.topK || 10;
    const minScore = args.minScore || 0.5;

    // 1. Generate query embedding
    const queryEmbedding = await generateQueryEmbedding(args.query);

    if (!queryEmbedding) {
      // Fallback to keyword search if embedding fails
      return await keywordSearch(ctx, args.query, args.documentTypes, args.equipmentClasses, topK);
    }

    // 2. Get all documents matching filters
    const documents = await ctx.runQuery(api.documents.list, {
      type: args.documentTypes?.[0], // API only supports one type filter
      processingStatus: "completed",
    });

    // Filter by equipment classes if specified
    const filteredDocs = args.equipmentClasses
      ? documents.filter(doc =>
          doc.equipmentClasses.some(ec => args.equipmentClasses!.includes(ec))
        )
      : documents;

    if (filteredDocs.length === 0) {
      return [];
    }

    // 3. Get chunks for matching documents
    const allChunks: Array<{
      chunk: Doc<"documentChunks">;
      document: Doc<"documents">;
    }> = [];

    for (const doc of filteredDocs) {
      const chunks = await ctx.runQuery(api.documents.getChunks, {
        documentId: doc._id,
      });

      for (const chunk of chunks) {
        allChunks.push({ chunk, document: doc });
      }
    }

    // 4. Calculate similarity scores
    const scoredChunks = allChunks
      .filter(({ chunk }) => chunk.embedding && chunk.embedding.length > 0)
      .map(({ chunk, document }) => ({
        chunkId: chunk._id,
        documentId: document._id,
        documentName: document.name,
        documentType: document.type,
        content: chunk.content,
        sectionTitle: chunk.sectionTitle,
        keywords: chunk.keywords,
        similarityScore: cosineSimilarity(queryEmbedding, chunk.embedding!),
      }))
      .filter(result => result.similarityScore >= minScore)
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, topK);

    return scoredChunks;
  },
});

/**
 * Query for OEM-specific content
 */
export const queryOEMContent = action({
  args: {
    equipmentClass: v.string(),
    manufacturer: v.optional(v.string()),
    taskDescription: v.string(),
    topK: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<RAGResult[]> => {
    const topK = args.topK || 5;

    // Build a query that focuses on OEM procedures
    const query = `${args.equipmentClass} ${args.manufacturer || ""} maintenance procedure: ${args.taskDescription}`;

    const results = await ctx.runAction(api.generation.rag.queryDocuments, {
      query,
      documentTypes: ["oem_manual"],
      equipmentClasses: [args.equipmentClass],
      topK,
      minScore: 0.4,
    });

    return results;
  },
});

/**
 * Query for regulatory requirements
 */
export const queryRegulations = action({
  args: {
    jurisdictions: v.array(v.string()),
    hazardClasses: v.array(v.string()),
    taskDescription: v.string(),
    topK: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<RAGResult[]> => {
    const topK = args.topK || 5;

    // Build regulatory-focused query
    const hazardTerms = args.hazardClasses.join(" ");
    const jurisdictionTerms = args.jurisdictions.join(" ");
    const query = `${jurisdictionTerms} regulation requirement ${hazardTerms}: ${args.taskDescription}`;

    const results = await ctx.runAction(api.generation.rag.queryDocuments, {
      query,
      documentTypes: ["regulation"],
      topK,
      minScore: 0.35,
    });

    return results;
  },
});

/**
 * Query for site-specific procedures
 */
export const querySiteProcedures = action({
  args: {
    siteCode: v.string(),
    taskCategory: v.string(),
    topK: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<RAGResult[]> => {
    const topK = args.topK || 3;

    const query = `${args.siteCode} site procedure ${args.taskCategory}`;

    const results = await ctx.runAction(api.generation.rag.queryDocuments, {
      query,
      documentTypes: ["site_procedure"],
      topK,
      minScore: 0.4,
    });

    return results;
  },
});

// ==========================================================================
// HELPER FUNCTIONS
// ==========================================================================

/**
 * Generate embedding for query text
 */
async function generateQueryEmbedding(query: string): Promise<number[] | null> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (!apiKey) {
    console.warn("No Gemini API key found, falling back to keyword search");
    return null;
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "models/text-embedding-004",
          content: {
            parts: [{ text: query }],
          },
        }),
      }
    );

    if (!response.ok) {
      console.error("Embedding API error:", await response.text());
      return null;
    }

    const data = await response.json();
    return data.embedding.values;
  } catch (error) {
    console.error("Failed to generate query embedding:", error);
    return null;
  }
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;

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
 * Fallback keyword-based search
 */
async function keywordSearch(
  ctx: any,
  query: string,
  documentTypes?: string[],
  equipmentClasses?: string[],
  topK: number = 10
): Promise<RAGResult[]> {
  // Extract keywords from query
  const queryKeywords = query.toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(w => w.length > 3);

  // Get documents
  const documents = await ctx.runQuery(api.documents.list, {
    type: documentTypes?.[0],
    processingStatus: "completed",
  });

  const filteredDocs = equipmentClasses
    ? documents.filter((doc: Doc<"documents">) =>
        doc.equipmentClasses.some(ec => equipmentClasses.includes(ec))
      )
    : documents;

  // Search chunks using keyword matching
  const results: RAGResult[] = [];

  for (const doc of filteredDocs) {
    const chunks = await ctx.runQuery(api.documents.getChunks, {
      documentId: doc._id,
    });

    for (const chunk of chunks) {
      // Calculate keyword overlap score
      const chunkKeywords = new Set(chunk.keywords.map((k: string) => k.toLowerCase()));
      const contentLower = chunk.content.toLowerCase();

      let score = 0;
      for (const keyword of queryKeywords) {
        if (chunkKeywords.has(keyword)) {
          score += 2; // Keyword match
        } else if (contentLower.includes(keyword)) {
          score += 1; // Content match
        }
      }

      // Normalize score
      const normalizedScore = Math.min(score / (queryKeywords.length * 2), 1);

      if (normalizedScore > 0.2) {
        results.push({
          chunkId: chunk._id,
          documentId: doc._id,
          documentName: doc.name,
          documentType: doc.type,
          content: chunk.content,
          sectionTitle: chunk.sectionTitle,
          keywords: chunk.keywords,
          similarityScore: normalizedScore,
        });
      }
    }
  }

  // Sort by score and return top K
  return results
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, topK);
}

// ==========================================================================
// CONTEXT BUILDING FOR AGENTS
// ==========================================================================

/**
 * Build context string from RAG results for use in prompts
 */
export function buildContextFromResults(
  results: RAGResult[],
  maxChars: number = 8000
): string {
  if (results.length === 0) {
    return "No relevant documents found.";
  }

  let context = "";
  let charCount = 0;

  for (const result of results) {
    const entry = `
--- Source: ${result.documentName} (${result.documentType}) ---
${result.sectionTitle ? `Section: ${result.sectionTitle}\n` : ""}
${result.content}
[Relevance: ${(result.similarityScore * 100).toFixed(0)}%]

`;

    if (charCount + entry.length > maxChars) {
      break;
    }

    context += entry;
    charCount += entry.length;
  }

  return context.trim();
}

/**
 * Format results as citations for SOP references
 */
export function formatCitations(results: RAGResult[]): Array<{
  id: string;
  type: string;
  source: string;
  section?: string;
}> {
  return results.map((result, index) => ({
    id: `ref-${index + 1}`,
    type: result.documentType,
    source: result.documentName,
    section: result.sectionTitle,
  }));
}
