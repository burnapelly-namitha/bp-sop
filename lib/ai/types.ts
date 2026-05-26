// ============================================================================
// AI PROVIDER TYPES - Interfaces for swappable AI providers
// ============================================================================

import { z } from "zod"

// ==========================================================================
// CORE INTERFACES
// ==========================================================================

/**
 * Options for text generation
 */
export interface GenerateOptions {
  /** Temperature for randomness (0.0 - 1.0) */
  temperature?: number
  /** Maximum tokens to generate */
  maxTokens?: number
  /** System prompt to set context */
  systemPrompt?: string
  /** Expected response format */
  responseFormat?: "text" | "json"
  /** Stop sequences */
  stopSequences?: string[]
}

/**
 * Result from text generation
 */
export interface GenerateResult {
  /** Generated text */
  text: string
  /** Token usage statistics */
  usage: {
    inputTokens: number
    outputTokens: number
  }
  /** Reason generation stopped */
  finishReason: "stop" | "length" | "content_filter" | "error"
  /** Latency in milliseconds */
  latencyMs?: number
}

/**
 * Options for structured generation
 */
export interface StructuredGenerateOptions<T> extends GenerateOptions {
  /** Zod schema for validation */
  schema: z.ZodSchema<T>
  /** Description of expected output */
  schemaDescription?: string
}

/**
 * Main AI Provider interface - implement this to add new AI providers
 */
export interface AIProvider {
  /** Provider identifier */
  readonly providerId: string
  /** Model identifier */
  readonly modelId: string

  /**
   * Generate text from a prompt
   */
  generateText(
    prompt: string,
    options?: GenerateOptions
  ): Promise<GenerateResult>

  /**
   * Generate structured output matching a schema
   */
  generateStructured<T>(
    prompt: string,
    options: StructuredGenerateOptions<T>
  ): Promise<T>

  /**
   * Generate embedding vector for text
   */
  generateEmbedding(text: string): Promise<number[]>

  /**
   * Generate embeddings for multiple texts (batch)
   */
  generateEmbeddings(texts: string[]): Promise<number[][]>
}

// ==========================================================================
// CONFIGURATION
// ==========================================================================

/**
 * AI Provider configuration
 */
export interface AIProviderConfig {
  /** Provider type */
  provider: "gemini" | "azure-openai" | "openai" | "anthropic"
  /** API key */
  apiKey: string
  /** API endpoint (for Azure OpenAI) */
  endpoint?: string
  /** Model ID override */
  modelId?: string
  /** Embedding model ID override */
  embeddingModelId?: string
  /** Default temperature */
  defaultTemperature?: number
  /** Default max tokens */
  defaultMaxTokens?: number
}

// ==========================================================================
// AGENT TYPES
// ==========================================================================

/**
 * Context passed to each agent in the pipeline
 */
export interface AgentContext {
  /** SOP ID being generated */
  sopId: string
  /** Site information */
  site: {
    id: string
    name: string
    code: string
    climateZone: string
    jurisdictions: string[]
    operationalProfile: {
      throughputTier: string
      operatingHours: string
    }
  }
  /** Asset information */
  asset: {
    id: string
    name: string
    equipmentClass: string
    manufacturer: string
    model: string
    hazardClasses: string[]
    criticalityTier: string
  }
  /** Task template information */
  task: {
    id: string
    name: string
    description: string
    category: string
    safetyTags: string[]
    isSafetyCritical: boolean
  }
  /** Results from previous agents */
  previousResults: Record<string, AgentResult>
  /** Function to retrieve relevant documents */
  retrieveDocuments: (
    query: string,
    options?: RetrievalOptions
  ) => Promise<RetrievedDocument[]>
  /** AI provider instance */
  ai: AIProvider
}

/**
 * Options for document retrieval
 */
export interface RetrievalOptions {
  /** Document types to include */
  documentTypes?: string[]
  /** Equipment classes to filter by */
  equipmentClasses?: string[]
  /** Jurisdictions to filter by */
  jurisdictions?: string[]
  /** Maximum results to return */
  limit?: number
  /** Minimum similarity score */
  minScore?: number
}

/**
 * Retrieved document from RAG
 */
export interface RetrievedDocument {
  /** Document ID */
  documentId: string
  /** Chunk ID */
  chunkId: string
  /** Content text */
  content: string
  /** Citation information */
  citation: {
    source: string
    page?: number
    section?: string
  }
  /** Similarity score */
  score: number
  /** Content type */
  contentType: string
}

/**
 * AI decision made during generation
 */
export interface AIDecision {
  /** Type of decision */
  type: string
  /** Decision made */
  decision: string
  /** Rationale for decision */
  rationale: string
  /** Confidence score (0.0 - 1.0) */
  confidence: number
  /** Evidence references */
  evidenceIds: string[]
  /** Summary of evidence */
  evidenceSummary: string
  /** Whether human validation is needed */
  requiresHumanValidation: boolean
  /** Reason for needing validation */
  validationReason?: string
}

/**
 * Result from an agent execution
 */
export interface AgentResult {
  /** Whether execution succeeded */
  success: boolean
  /** Agent-specific output data */
  data: unknown
  /** Decisions made during execution */
  decisions: AIDecision[]
  /** Citations used */
  citations: {
    id: string
    documentId: string
    page?: number
    section?: string
    snippet: string
  }[]
  /** Any errors encountered */
  errors?: string[]
  /** Execution time in ms */
  executionTimeMs?: number
}

/**
 * SOP Agent interface - implement this to create new agents
 */
export interface SOPAgent {
  /** Agent name */
  readonly name: string
  /** Agent version */
  readonly version: string
  /** Agent description */
  readonly description: string

  /**
   * Execute the agent
   */
  execute(context: AgentContext): Promise<AgentResult>
}

// ==========================================================================
// PROMPT TYPES
// ==========================================================================

/**
 * Prompt template definition
 */
export interface PromptTemplate {
  /** Template ID */
  id: string
  /** Template version */
  version: string
  /** System prompt */
  systemPrompt: string
  /** User prompt template (with {{variables}}) */
  userPromptTemplate: string
  /** Expected output schema description */
  outputSchema?: string
}

/**
 * Compiled prompt ready for execution
 */
export interface CompiledPrompt {
  /** System prompt */
  system: string
  /** User prompt */
  user: string
  /** Variables used */
  variables: Record<string, unknown>
}
