// ============================================================================
// AI MODULE - Exports and factory for AI providers
// ============================================================================

import type { AIProvider, AIProviderConfig } from "./types"
import { GeminiProvider } from "./providers/gemini"
import { AzureOpenAIProvider } from "./providers/azure-openai"

// ==========================================================================
// PROVIDER FACTORY
// ==========================================================================

/**
 * Create an AI provider based on configuration
 */
export function createAIProvider(config: AIProviderConfig): AIProvider {
  switch (config.provider) {
    case "gemini":
      return new GeminiProvider({
        apiKey: config.apiKey,
        modelId: config.modelId,
        embeddingModelId: config.embeddingModelId,
      })
    case "azure-openai":
      return new AzureOpenAIProvider({
        apiKey: config.apiKey,
        endpoint: config.endpoint,
        deploymentId: config.modelId,
        embeddingModelId: config.embeddingModelId,
      })
    case "openai":
      // TODO: Implement OpenAI provider
      throw new Error("OpenAI provider not yet implemented")
    case "anthropic":
      // TODO: Implement Anthropic provider
      throw new Error("Anthropic provider not yet implemented")
    default:
      throw new Error(`Unknown AI provider: ${config.provider}`)
  }
}

/**
 * Get the default AI provider Azure fallback Gemini
 */
export function getDefaultAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER || "gemini"

  if (provider === "azure-openai") {
    return new AzureOpenAIProvider()
  }
  return new GeminiProvider()
}
