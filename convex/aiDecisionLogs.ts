import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List AI decision logs for a SOP
 */
export const listBySop = query({
  args: {
    sopId: v.id("sops"),
    agentName: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;

    let logsQuery;
    if (args.agentName) {
      const agentName = args.agentName;
      logsQuery = ctx.db
        .query("aiDecisionLogs")
        .withIndex("by_agent", (q) => q.eq("agentName", agentName));
    } else {
      logsQuery = ctx.db
        .query("aiDecisionLogs")
        .withIndex("by_sop", (q) => q.eq("sopId", args.sopId));
    }

    const logs = await logsQuery.order("desc").take(limit);

    // Filter by sopId if we used agent index
    if (args.agentName) {
      return logs.filter((log) => log.sopId === args.sopId);
    }

    return logs;
  },
});

/**
 * Get decisions requiring human validation
 */
export const listRequiringValidation = query({
  args: {
    sopId: v.optional(v.id("sops")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;

    const logs = await ctx.db
      .query("aiDecisionLogs")
      .withIndex("by_requires_validation", (q) =>
        q.eq("requiresHumanValidation", true)
      )
      .order("desc")
      .take(limit);

    if (args.sopId) {
      return logs.filter((log) => log.sopId === args.sopId);
    }

    return logs;
  },
});

/**
 * Get decision statistics for a SOP
 */
export const getStats = query({
  args: { sopId: v.id("sops") },
  handler: async (ctx, args) => {
    const logs = await ctx.db
      .query("aiDecisionLogs")
      .withIndex("by_sop", (q) => q.eq("sopId", args.sopId))
      .collect();

    if (logs.length === 0) {
      return null;
    }

    // Aggregate statistics
    const byAgent: Record<string, number> = {};
    const byType: Record<string, number> = {};
    let totalConfidence = 0;
    let requiresValidationCount = 0;
    let totalTokens = 0;
    let totalLatency = 0;

    for (const log of logs) {
      byAgent[log.agentName] = (byAgent[log.agentName] || 0) + 1;
      byType[log.decisionType] = (byType[log.decisionType] || 0) + 1;
      totalConfidence += log.confidence;
      if (log.requiresHumanValidation) requiresValidationCount++;
      if (log.inputTokens) totalTokens += log.inputTokens;
      if (log.outputTokens) totalTokens += log.outputTokens;
      if (log.latencyMs) totalLatency += log.latencyMs;
    }

    return {
      totalDecisions: logs.length,
      averageConfidence: totalConfidence / logs.length,
      requiresValidationCount,
      byAgent,
      byType,
      totalTokens,
      averageLatencyMs: logs.length > 0 ? totalLatency / logs.length : 0,
      citationCount: [...new Set(logs.flatMap((l) => l.evidenceIds))].length,
    };
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Create an AI decision log entry
 */
export const create = internalMutation({
  args: {
    sopId: v.id("sops"),
    agentName: v.string(),
    agentVersion: v.string(),
    decisionType: v.string(),
    decision: v.string(),
    rationale: v.string(),
    confidence: v.number(),
    evidenceIds: v.array(v.string()),
    evidenceSummary: v.string(),
    requiresHumanValidation: v.boolean(),
    validationReason: v.optional(v.string()),
    modelId: v.string(),
    promptVersion: v.string(),
    inputTokens: v.optional(v.number()),
    outputTokens: v.optional(v.number()),
    latencyMs: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("aiDecisionLogs", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

/**
 * Bulk create decision logs (for batch operations)
 */
export const bulkCreate = internalMutation({
  args: {
    logs: v.array(
      v.object({
        sopId: v.id("sops"),
        agentName: v.string(),
        agentVersion: v.string(),
        decisionType: v.string(),
        decision: v.string(),
        rationale: v.string(),
        confidence: v.number(),
        evidenceIds: v.array(v.string()),
        evidenceSummary: v.string(),
        requiresHumanValidation: v.boolean(),
        validationReason: v.optional(v.string()),
        modelId: v.string(),
        promptVersion: v.string(),
        inputTokens: v.optional(v.number()),
        outputTokens: v.optional(v.number()),
        latencyMs: v.optional(v.number()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const ids = [];

    for (const log of args.logs) {
      const id = await ctx.db.insert("aiDecisionLogs", {
        ...log,
        createdAt: now,
      });
      ids.push(id);
    }

    return ids;
  },
});
