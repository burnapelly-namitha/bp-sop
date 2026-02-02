"use node";

import { action, internalAction } from "../_generated/server";
import { v } from "convex/values";
import { internal, api } from "../_generated/api";
import { Id } from "../_generated/dataModel";

// ==========================================================================
// CONFIGURATION
// ==========================================================================

const CHUNK_SIZE = 1000; // Characters per chunk
const CHUNK_OVERLAP = 200; // Overlap between chunks
const MAX_CHUNKS_PER_DOCUMENT = 500;

// ==========================================================================
// DOCUMENT PROCESSING ACTION
// ==========================================================================

/**
 * Process a document: extract text, chunk, and generate embeddings
 */
export const processDocument = action({
  args: {
    documentId: v.id("documents"),
  },
  handler: async (ctx, args): Promise<{ success: boolean; chunkCount: number; error?: string }> => {
    try {
      // 1. Update status to processing
      await ctx.runMutation(internal.documents.updateProcessingStatus, {
        id: args.documentId,
        status: "processing",
      });

      // 2. Get document info
      const document = await ctx.runQuery(api.documents.get, { id: args.documentId });
      if (!document) {
        throw new Error("Document not found");
      }

      // 3. Get file content from storage
      if (!document.fileId) {
        throw new Error("Document has no file attached");
      }
      const fileUrl = await ctx.storage.getUrl(document.fileId);
      if (!fileUrl) {
        throw new Error("File not found in storage");
      }

      // 4. Fetch and extract text
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`);
      }

      let text: string;
      const contentType = document.mimeType.toLowerCase();

      if (contentType.includes("text") || contentType.includes("plain")) {
        // Plain text file
        text = await response.text();
      } else if (contentType.includes("pdf")) {
        // For PDF files, we need specialized parsing
        // For now, we'll extract what we can or note that PDF support is limited
        const buffer = await response.arrayBuffer();
        text = await extractPDFText(Buffer.from(buffer));
      } else {
        // For other types, try to read as text
        text = await response.text();
      }

      if (!text || text.trim().length === 0) {
        throw new Error("No text content could be extracted from the document");
      }

      // 5. Chunk the text
      const chunks = chunkText(text, CHUNK_SIZE, CHUNK_OVERLAP);

      if (chunks.length > MAX_CHUNKS_PER_DOCUMENT) {
        console.warn(`Document has ${chunks.length} chunks, limiting to ${MAX_CHUNKS_PER_DOCUMENT}`);
        chunks.splice(MAX_CHUNKS_PER_DOCUMENT);
      }

      // 6. Generate embeddings for each chunk
      // Note: In a production system, you'd use batch embedding API
      const chunksWithEmbeddings = await generateChunkEmbeddings(chunks, document);

      // 7. Store chunks in database
      await ctx.runMutation(internal.documents.createChunks, {
        chunks: chunksWithEmbeddings.map((chunk, index) => ({
          documentId: args.documentId,
          chunkIndex: index,
          content: chunk.content,
          pageStart: chunk.pageStart,
          pageEnd: chunk.pageEnd,
          sectionTitle: chunk.sectionTitle,
          contentType: "text",
          keywords: extractKeywords(chunk.content),
          embedding: chunk.embedding,
        })),
      });

      // 8. Update document status
      await ctx.runMutation(internal.documents.updateProcessingStatus, {
        id: args.documentId,
        status: "completed",
        chunkCount: chunksWithEmbeddings.length,
      });

      return {
        success: true,
        chunkCount: chunksWithEmbeddings.length,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      // Update document status to failed
      await ctx.runMutation(internal.documents.updateProcessingStatus, {
        id: args.documentId,
        status: "failed",
        error: errorMessage,
      });

      return {
        success: false,
        chunkCount: 0,
        error: errorMessage,
      };
    }
  },
});

// ==========================================================================
// TEXT EXTRACTION
// ==========================================================================

/**
 * Extract text from PDF buffer
 * Note: This is a simplified implementation. For production,
 * consider using pdf-parse or similar library
 */
async function extractPDFText(buffer: Buffer): Promise<string> {
  // Simple PDF text extraction - looks for text streams
  // This is a basic implementation that works for simple PDFs
  const content = buffer.toString("binary");

  // Look for text between stream markers
  const textMatches: string[] = [];
  const streamRegex = /stream\s*([\s\S]*?)\s*endstream/g;
  let match;

  while ((match = streamRegex.exec(content)) !== null) {
    const streamContent = match[1];
    // Look for text operators
    const textOps = streamContent.match(/\(([^)]*)\)\s*Tj/g);
    if (textOps) {
      for (const op of textOps) {
        const textMatch = op.match(/\(([^)]*)\)/);
        if (textMatch) {
          textMatches.push(textMatch[1]);
        }
      }
    }

    // Also look for TJ arrays
    const tjArrays = streamContent.match(/\[(.*?)\]\s*TJ/g);
    if (tjArrays) {
      for (const arr of tjArrays) {
        const texts = arr.match(/\(([^)]*)\)/g);
        if (texts) {
          textMatches.push(texts.map(t => t.slice(1, -1)).join(""));
        }
      }
    }
  }

  // Join extracted text
  let extractedText = textMatches.join(" ");

  // Clean up the text
  extractedText = extractedText
    .replace(/\\r\\n|\\n|\\r/g, "\n")
    .replace(/\\t/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // If we couldn't extract text, return a message
  if (extractedText.length < 50) {
    return `[PDF document: ${buffer.length} bytes. For full text extraction, please install pdf-parse library or convert to text format.]`;
  }

  return extractedText;
}

// ==========================================================================
// TEXT CHUNKING
// ==========================================================================

interface TextChunk {
  content: string;
  pageStart?: number;
  pageEnd?: number;
  sectionTitle?: string;
}

/**
 * Split text into overlapping chunks
 */
function chunkText(
  text: string,
  chunkSize: number,
  overlap: number
): TextChunk[] {
  const chunks: TextChunk[] = [];

  // First, try to split by paragraphs/sections
  const paragraphs = text.split(/\n\n+/);
  let currentChunk = "";
  let currentSection = "";

  for (const paragraph of paragraphs) {
    // Check if this is a section header (simple heuristic)
    const isHeader = paragraph.length < 100 &&
                     (paragraph.match(/^[A-Z\d][\w\s]+:?\s*$/) ||
                      paragraph.match(/^\d+\.\s+\w/));

    if (isHeader) {
      currentSection = paragraph.trim();
    }

    if (currentChunk.length + paragraph.length > chunkSize) {
      // Save current chunk
      if (currentChunk.trim()) {
        chunks.push({
          content: currentChunk.trim(),
          sectionTitle: currentSection || undefined,
        });
      }

      // Start new chunk with overlap
      const overlapText = currentChunk.slice(-overlap);
      currentChunk = overlapText + paragraph + "\n\n";
    } else {
      currentChunk += paragraph + "\n\n";
    }
  }

  // Don't forget the last chunk
  if (currentChunk.trim()) {
    chunks.push({
      content: currentChunk.trim(),
      sectionTitle: currentSection || undefined,
    });
  }

  // If we still have chunks that are too long, split them further
  const finalChunks: TextChunk[] = [];
  for (const chunk of chunks) {
    if (chunk.content.length > chunkSize * 1.5) {
      // Split by sentences
      const sentences = chunk.content.match(/[^.!?]+[.!?]+/g) || [chunk.content];
      let subChunk = "";

      for (const sentence of sentences) {
        if (subChunk.length + sentence.length > chunkSize) {
          if (subChunk.trim()) {
            finalChunks.push({
              content: subChunk.trim(),
              sectionTitle: chunk.sectionTitle,
            });
          }
          subChunk = sentence;
        } else {
          subChunk += sentence;
        }
      }

      if (subChunk.trim()) {
        finalChunks.push({
          content: subChunk.trim(),
          sectionTitle: chunk.sectionTitle,
        });
      }
    } else {
      finalChunks.push(chunk);
    }
  }

  return finalChunks;
}

// ==========================================================================
// EMBEDDING GENERATION
// ==========================================================================

interface ChunkWithEmbedding extends TextChunk {
  embedding?: number[];
}

/**
 * Generate embeddings for chunks using Gemini
 */
async function generateChunkEmbeddings(
  chunks: TextChunk[],
  document: { name: string; type: string }
): Promise<ChunkWithEmbedding[]> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (!apiKey) {
    console.warn("No Gemini API key found, skipping embedding generation");
    return chunks.map(chunk => ({ ...chunk, embedding: undefined }));
  }

  const results: ChunkWithEmbedding[] = [];
  const batchSize = 5; // Process in batches to avoid rate limits

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);

    const embeddings = await Promise.all(
      batch.map(async (chunk) => {
        try {
          const embedding = await generateEmbedding(
            `${document.type}: ${chunk.sectionTitle || document.name}\n\n${chunk.content}`,
            apiKey
          );
          return { ...chunk, embedding };
        } catch (error) {
          console.error("Embedding generation failed for chunk:", error);
          return { ...chunk, embedding: undefined };
        }
      })
    );

    results.push(...embeddings);

    // Small delay between batches to avoid rate limiting
    if (i + batchSize < chunks.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  return results;
}

/**
 * Generate embedding for a single text using Gemini API
 */
async function generateEmbedding(text: string, apiKey: string): Promise<number[]> {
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
          parts: [{ text }],
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Embedding API error: ${error}`);
  }

  const data = await response.json();
  return data.embedding.values;
}

// ==========================================================================
// KEYWORD EXTRACTION
// ==========================================================================

/**
 * Extract keywords from text using simple heuristics
 */
function extractKeywords(text: string): string[] {
  // Common stop words to filter out
  const stopWords = new Set([
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
    "of", "with", "by", "from", "as", "is", "was", "are", "were", "been",
    "be", "have", "has", "had", "do", "does", "did", "will", "would", "could",
    "should", "may", "might", "must", "can", "this", "that", "these", "those",
    "it", "its", "they", "them", "their", "we", "us", "our", "you", "your",
    "he", "she", "him", "her", "his", "i", "me", "my", "not", "no", "if",
    "then", "else", "when", "where", "what", "which", "who", "how", "all",
    "each", "every", "both", "few", "more", "most", "other", "some", "such",
    "only", "own", "same", "so", "than", "too", "very", "just", "also",
  ]);

  // Extract words, filter and count
  const words = text.toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(word =>
      word.length > 3 &&
      !stopWords.has(word) &&
      !word.match(/^\d+$/)
    );

  // Count word frequency
  const wordCount: Record<string, number> = {};
  for (const word of words) {
    wordCount[word] = (wordCount[word] || 0) + 1;
  }

  // Get top keywords by frequency
  const sortedWords = Object.entries(wordCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([word]) => word);

  return sortedWords;
}

// ==========================================================================
// SCHEDULED PROCESSING
// ==========================================================================

/**
 * Process all pending documents
 * This can be called by a scheduled job or manually
 */
export const processPendingDocuments = internalAction({
  args: {},
  handler: async (ctx): Promise<{
    processed: number;
    results: Array<{
      documentId: Id<"documents">;
      success: boolean;
      chunkCount: number;
      error?: string;
    }>;
  }> => {
    // Get all pending documents
    const pendingDocs = await ctx.runQuery(api.documents.list, {
      processingStatus: "pending",
    });

    const results: Array<{
      documentId: Id<"documents">;
      success: boolean;
      chunkCount: number;
      error?: string;
    }> = [];

    for (const doc of pendingDocs) {
      const result = await ctx.runAction(api.generation.documentProcessor.processDocument, {
        documentId: doc._id,
      });
      results.push({ documentId: doc._id, ...result });
    }

    return {
      processed: results.length,
      results,
    };
  },
});
