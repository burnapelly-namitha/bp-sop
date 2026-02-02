import { internalMutation, query } from "../_generated/server";
import { v } from "convex/values";

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * Get generation job by ID
 */
export const get = query({
  args: { id: v.id("generationJobs") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get job for a SOP
 */
export const getBySop = query({
  args: { sopId: v.id("sops") },
  handler: async (ctx, args) => {
    const sop = await ctx.db.get(args.sopId);
    if (!sop?.generationJobId) return null;
    return await ctx.db.get(sop.generationJobId);
  },
});

// ==========================================================================
// INTERNAL MUTATIONS FOR JOB MANAGEMENT
// ==========================================================================

/**
 * Create a generation job
 */
export const createJob = internalMutation({
  args: {
    sopId: v.id("sops"),
    siteId: v.id("sites"),
    assetId: v.id("assets"),
    taskTemplateId: v.id("taskTemplates"),
    createdBy: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("generationJobs", {
      siteId: args.siteId,
      assetId: args.assetId,
      taskTemplateId: args.taskTemplateId,
      status: "running",
      progress: { total: 5, completed: 0, failed: 0, inProgress: 1 },
      agentProgress: {
        currentAgent: "classification",
        completedAgents: [],
      },
      generatedSopIds: [args.sopId],
      errors: [],
      startedAt: Date.now(),
      createdBy: args.createdBy,
      createdAt: Date.now(),
    });
  },
});

/**
 * Update agent progress
 */
export const updateProgress = internalMutation({
  args: {
    jobId: v.id("generationJobs"),
    agentName: v.string(),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job) return;

    const completedAgents =
      args.status === "complete"
        ? [...(job.agentProgress?.completedAgents || []), args.agentName]
        : job.agentProgress?.completedAgents || [];

    await ctx.db.patch(args.jobId, {
      agentProgress: {
        currentAgent: args.status === "running" ? args.agentName : undefined,
        completedAgents,
        agentTimings: job.agentProgress?.agentTimings,
      },
      progress: {
        ...job.progress,
        completed: completedAgents.length,
        inProgress: args.status === "running" ? 1 : 0,
      },
    });
  },
});

/**
 * Complete a generation job
 */
export const completeJob = internalMutation({
  args: {
    jobId: v.id("generationJobs"),
    sopId: v.id("sops"),
    duration: v.number(),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job) return;

    await ctx.db.patch(args.jobId, {
      status: "completed",
      progress: { ...job.progress, completed: 5, inProgress: 0 },
      completedAt: Date.now(),
    });

    // Update SOP with job reference
    await ctx.db.patch(args.sopId, {
      generationJobId: args.jobId,
    });
  },
});

/**
 * Mark a generation job as failed
 */
export const failJob = internalMutation({
  args: {
    jobId: v.id("generationJobs"),
    error: v.string(),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job) return;

    await ctx.db.patch(args.jobId, {
      status: "failed",
      errors: [...job.errors, { error: args.error, timestamp: Date.now() }],
      completedAt: Date.now(),
    });
  },
});
