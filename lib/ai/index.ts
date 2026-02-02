// ============================================================================
// AI MODULE - Exports and factory for AI providers
// ============================================================================

export * from "./types";
export * from "./providers/gemini";

import type { AIProvider, AIProviderConfig } from "./types";
import { GeminiProvider } from "./providers/gemini";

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
      });
    case "openai":
      // TODO: Implement OpenAI provider
      throw new Error("OpenAI provider not yet implemented");
    case "anthropic":
      // TODO: Implement Anthropic provider
      throw new Error("Anthropic provider not yet implemented");
    default:
      throw new Error(`Unknown AI provider: ${config.provider}`);
  }
}

/**
 * Get the default AI provider (Gemini)
 */
export function getDefaultAIProvider(): AIProvider {
  return new GeminiProvider();
}
