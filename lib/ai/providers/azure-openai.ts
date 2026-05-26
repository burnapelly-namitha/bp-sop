// ============================================================================
// AZURE OPENAI AI PROVIDER - Implementation of AIProvider for Azure OpenAI
// ============================================================================

import { createOpenAI } from "@ai-sdk/openai"
import { generateText, embed } from "ai"
import { z } from "zod"
import type {
  AIProvider,
  GenerateOptions,
  GenerateResult,
  StructuredGenerateOptions,
} from "../types"

// ==========================================================================
// CONFIGURATION
// ==========================================================================

const DEFAULT_MODEL = "gpt-4"
const DEFAULT_EMBEDDING_MODEL = "text-embedding-3-small"
const DEFAULT_TEMPERATURE = 0.7
const DEFAULT_MAX_TOKENS = 4096

// ==========================================================================
// AZURE OPENAI PROVIDER IMPLEMENTATION
// ==========================================================================

export class AzureOpenAIProvider implements AIProvider {
  readonly providerId = "azure-openai"
  readonly modelId: string

  private client: ReturnType<typeof createOpenAI>
  private embeddingModelId: string

  constructor(config?: {
    apiKey?: string
    endpoint?: string
    deploymentId?: string
    embeddingDeploymentId?: string
    modelId?: string
    embeddingModelId?: string
  }) {
    const apiKey = config?.apiKey || process.env.AZURE_OPENAI_API_KEY
    const endpoint = config?.endpoint || process.env.AZURE_OPENAI_ENDPOINT
    const deploymentId =
      config?.deploymentId ||
      process.env.AZURE_OPENAI_DEPLOYMENT_ID ||
      DEFAULT_MODEL

    if (!apiKey || !endpoint) {
      throw new Error(
        "AZURE_OPENAI_API_KEY and AZURE_OPENAI_ENDPOINT are required for Azure OpenAI"
      )
    }

    // Use Vercel's OpenAI SDK with Azure compatibility
    // The new version uses baseURL with Azure endpoint format
    this.client = createOpenAI({
      apiKey,
      baseURL: `${endpoint.replace(/\/$/, "")}/openai/deployments/${deploymentId}?api-version=2024-02-15-preview`,
    })

    this.modelId = config?.modelId || deploymentId
    this.embeddingModelId =
      config?.embeddingModelId ||
      process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT_ID ||
      DEFAULT_EMBEDDING_MODEL
  }

  /**
   * Generate text from a prompt
   */
  async generateText(
    prompt: string,
    options?: GenerateOptions
  ): Promise<GenerateResult> {
    const startTime = Date.now()
    const model = this.client(this.modelId)

    const systemPrompt = options?.systemPrompt || ""
    const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt

    try {
      const { text, usage, finishReason } = await generateText({
        model,
        prompt: fullPrompt,
        temperature: options?.temperature ?? DEFAULT_TEMPERATURE,
        maxOutputTokens: options?.maxTokens ?? DEFAULT_MAX_TOKENS,
        stopSequences: options?.stopSequences,
      })

      return {
        text,
        usage: {
          inputTokens: usage?.inputTokens || 0,
          outputTokens: usage?.outputTokens || 0,
        },
        finishReason: this.mapFinishReason(finishReason),
        latencyMs: Date.now() - startTime,
      }
    } catch (error) {
      console.error("Azure OpenAI generateText error:", error)
      throw error
    }
  }

  /**
   * Generate structured output matching a schema
   */
  async generateStructured<T>(
    prompt: string,
    options: StructuredGenerateOptions<T>
  ): Promise<T> {
    const schemaDescription = options.schemaDescription || "structured output"

    // Build a prompt that requests JSON output
    const structuredPrompt = `${prompt}

IMPORTANT: Respond with valid JSON matching this schema:
${options.schemaDescription || "The expected output format."}

Return ONLY the JSON object, no markdown code blocks, no explanations.`

    const result = await this.generateText(structuredPrompt, {
      ...options,
      temperature: options.temperature ?? 0.3, // Lower temperature for structured output
    })

    // Parse and validate the response
    let jsonText = result.text.trim()

    // Remove markdown code blocks if present
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "")
    }

    try {
      const parsed = JSON.parse(jsonText)
      return options.schema.parse(parsed)
    } catch (parseError) {
      console.error("Failed to parse structured output:", jsonText)
      throw new Error(
        `Failed to parse Azure OpenAI response as valid JSON: ${parseError}`
      )
    }
  }

  /**
   * Generate embedding vector for text
   */
  async generateEmbedding(text: string): Promise<number[]> {
    const model = this.client.textEmbeddingModel(this.embeddingModelId)

    const { embedding } = await embed({
      model,
      value: text,
    })

    return embedding
  }

  /**
   * Generate embeddings for multiple texts (batch)
   */
  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    // Process in parallel with rate limiting
    const BATCH_SIZE = 10
    const results: number[][] = []

    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      const batch = texts.slice(i, i + BATCH_SIZE)
      const batchResults = await Promise.all(
        batch.map((text) => this.generateEmbedding(text))
      )
      results.push(...batchResults)
    }

    return results
  }

  /**
   * Map Vercel AI SDK finish reason to our enum
   */
  private mapFinishReason(
    reason: string | undefined
  ): GenerateResult["finishReason"] {
    switch (reason) {
      case "stop":
        return "stop"
      case "length":
        return "length"
      case "content_filter":
        return "content_filter"
      default:
        return "stop"
    }
  }
}

// ==========================================================================
// HELPER FUNCTIONS
// ==========================================================================

/**
 * Compute cosine similarity between two vectors
 */
export function computeCosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have the same length")
  }

  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }

  if (normA === 0 || normB === 0) return 0
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}

/**
 * Find top-k most similar items based on embedding similarity
 */
export function findTopKSimilar<T extends { embedding?: number[] }>(
  queryEmbedding: number[],
  items: T[],
  k: number = 10
): Array<T & { similarityScore: number }> {
  const withScores = items
    .filter((item) => item.embedding && item.embedding.length > 0)
    .map((item) => ({
      ...item,
      similarityScore: computeCosineSimilarity(queryEmbedding, item.embedding!),
    }))
    .sort((a, b) => b.similarityScore - a.similarityScore)

  return withScores.slice(0, k)
}
