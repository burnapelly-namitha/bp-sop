import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";

// ==========================================================================
// VALIDATORS
// ==========================================================================

const riskTierValidator = v.union(
  v.literal("HIGH"),
  v.literal("MEDIUM"),
  v.literal("LOW")
);

const sopStatusValidator = v.union(
  v.literal("draft"),
  v.literal("generating"),
  v.literal("generation_failed"),
  v.literal("safety_review"),
  v.literal("sme_review"),
  v.literal("ehs_review"),
  v.literal("approved"),
  v.literal("published"),
  v.literal("archived")
);

const sopContentValidator = v.object({
  title: v.string(),
  purpose: v.string(),
  scope: v.string(),
  prerequisites: v.array(
    v.object({
      item: v.string(),
      category: v.string(),
    })
  ),
  ppe: v.array(
    v.object({
      item: v.string(),
      required: v.boolean(),
      specification: v.optional(v.string()),
    })
  ),
  warnings: v.array(
    v.object({
      type: v.string(),
      message: v.string(),
      citationId: v.optional(v.string()),
    })
  ),
  steps: v.array(
    v.object({
      number: v.number(),
      instruction: v.string(),
      notes: v.optional(v.array(v.string())),
      warnings: v.optional(v.array(v.string())),
      checkpoints: v.optional(v.array(v.string())),
      citationIds: v.optional(v.array(v.string())),
      isSafetyCheckpoint: v.boolean(),
    })
  ),
  emergencyProcedures: v.array(
    v.object({
      condition: v.string(),
      action: v.string(),
    })
  ),
  references: v.array(
    v.object({
      id: v.string(),
      type: v.string(),
      source: v.string(),
      section: v.optional(v.string()),
      page: v.optional(v.number()),
    })
  ),
  revisionHistory: v.array(
    v.object({
      version: v.number(),
      date: v.string(),
      author: v.string(),
      changes: v.string(),
    })
  ),
});

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List all SOPs with pagination
 */
export const list = query({
  args: {
    status: v.optional(sopStatusValidator),
    riskTier: v.optional(riskTierValidator),
    siteId: v.optional(v.id("sites")),
    limit: v.optional(v.number()),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 20;
    let sopsQuery;

    if (args.status) {
      const status = args.status;
      sopsQuery = ctx.db
        .query("sops")
        .withIndex("by_status", (q) => q.eq("status", status));
    } else if (args.riskTier) {
      const riskTier = args.riskTier;
      sopsQuery = ctx.db
        .query("sops")
        .withIndex("by_risk_tier", (q) => q.eq("riskTier", riskTier));
    } else if (args.siteId) {
      const siteId = args.siteId;
      sopsQuery = ctx.db
        .query("sops")
        .withIndex("by_site", (q) => q.eq("siteId", siteId));
    } else {
      sopsQuery = ctx.db.query("sops");
    }

    const sops = await sopsQuery.order("desc").take(limit + 1);

    const hasMore = sops.length > limit;
    const results = hasMore ? sops.slice(0, -1) : sops;

    return {
      items: results,
      hasMore,
      nextCursor: hasMore ? results[results.length - 1]._id : null,
    };
  },
});

/**
 * Get a single SOP by ID
 */
export const get = query({
  args: { id: v.id("sops") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get SOP by SOP number
 */
export const getBySopNumber = query({
  args: { sopNumber: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("sops")
      .withIndex("by_sop_number", (q) => q.eq("sopNumber", args.sopNumber))
      .unique();
  },
});

/**
 * Get SOP with all related data
 */
export const getWithDetails = query({
  args: { id: v.id("sops") },
  handler: async (ctx, args) => {
    const sop = await ctx.db.get(args.id);
    if (!sop) return null;

    const [site, asset, task, reviews] = await Promise.all([
      ctx.db.get(sop.siteId),
      ctx.db.get(sop.assetId),
      ctx.db.get(sop.taskTemplateId),
      ctx.db
        .query("reviews")
        .withIndex("by_sop", (q) => q.eq("sopId", args.id))
        .collect(),
    ]);

    return {
      ...sop,
      site,
      asset,
      task,
      reviews,
    };
  },
});

/**
 * Get generation progress for a SOP
 */
export const getGenerationProgress = query({
  args: { id: v.id("sops") },
  handler: async (ctx, args) => {
    const sop = await ctx.db.get(args.id);
    if (!sop || !sop.generationJobId) return null;

    const job = await ctx.db.get(sop.generationJobId);
    return job?.agentProgress || null;
  },
});

/**
 * Get pending SOPs for a reviewer role
 */
export const getPendingForReviewer = query({
  args: {
    reviewerRole: v.string(),
  },
  handler: async (ctx, args) => {
    // Map role to status
    const statusMap: Record<string, string> = {
      safety_specialist: "safety_review",
      sme: "sme_review",
      ehs_manager: "ehs_review",
    };

    const status = statusMap[args.reviewerRole];
    if (!status) return [];

    return await ctx.db
      .query("sops")
      .withIndex("by_status", (q) => q.eq("status", status as never))
      .collect();
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Create a new SOP (typically called by generation pipeline)
 */
export const create = mutation({
  args: {
    sopNumber: v.string(),
    siteId: v.id("sites"),
    assetId: v.id("assets"),
    taskTemplateId: v.id("taskTemplates"),
    riskTier: riskTierValidator,
    workflowTemplate: v.string(),
    isSafetyCritical: v.boolean(),
    generatedBy: v.string(),
    generationJobId: v.optional(v.id("generationJobs")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Check for duplicate SOP number
    const existing = await ctx.db
      .query("sops")
      .withIndex("by_sop_number", (q) => q.eq("sopNumber", args.sopNumber))
      .unique();

    if (existing) {
      throw new Error(`SOP with number "${args.sopNumber}" already exists`);
    }

    // Create empty content structure
    const emptyContent = {
      title: "",
      purpose: "",
      scope: "",
      prerequisites: [],
      ppe: [],
      warnings: [],
      steps: [],
      emergencyProcedures: [],
      references: [],
      revisionHistory: [],
    };

    return await ctx.db.insert("sops", {
      ...args,
      version: 1,
      status: "generating",
      content: emptyContent,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Update SOP content (typically after generation)
 */
export const updateContent = internalMutation({
  args: {
    id: v.id("sops"),
    content: sopContentValidator,
  },
  handler: async (ctx, args) => {
    return await ctx.db.patch(args.id, {
      content: args.content,
      generatedAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

/**
 * Update SOP status
 */
export const updateStatus = mutation({
  args: {
    id: v.id("sops"),
    status: sopStatusValidator,
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const updates: Record<string, unknown> = {
      status: args.status,
      updatedAt: Date.now(),
    };

    if (args.error) {
      updates.generationError = args.error;
    }

    if (args.status === "approved") {
      updates.approvedAt = Date.now();
    }

    if (args.status === "published") {
      updates.publishedAt = Date.now();
    }

    return await ctx.db.patch(args.id, updates);
  },
});

/**
 * Publish a SOP (with validation)
 */
export const publish = mutation({
  args: {
    id: v.id("sops"),
    publishedBy: v.string(),
  },
  handler: async (ctx, args) => {
    const sop = await ctx.db.get(args.id);
    if (!sop) {
      throw new Error("SOP not found");
    }

    // Validate safety-critical SOPs have all approvals
    if (sop.isSafetyCritical) {
      const reviews = await ctx.db
        .query("reviews")
        .withIndex("by_sop", (q) => q.eq("sopId", args.id))
        .collect();

      const requiredStages = ["safety_review", "sme_review", "ehs_review"];
      const approvedStages = reviews
        .filter(
          (r) => r.decision === "approved" || r.decision === "approved_with_edits"
        )
        .map((r) => r.stage);

      const missingStages = requiredStages.filter(
        (stage) => !approvedStages.includes(stage)
      );

      if (missingStages.length > 0) {
        throw new Error(
          `Cannot publish safety-critical SOP. Missing approvals: ${missingStages.join(", ")}`
        );
      }

      // Check all signatures
      const unsignedReviews = reviews.filter(
        (r) =>
          (r.decision === "approved" || r.decision === "approved_with_edits") &&
          !r.signature
      );

      if (unsignedReviews.length > 0) {
        throw new Error("All reviewers must sign before publishing");
      }
    }

    // Update status
    return await ctx.db.patch(args.id, {
      status: "published",
      publishedAt: Date.now(),
      publishedBy: args.publishedBy,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Archive a SOP
 */
export const archive = mutation({
  args: { id: v.id("sops") },
  handler: async (ctx, args) => {
    return await ctx.db.patch(args.id, {
      status: "archived",
      updatedAt: Date.now(),
    });
  },
});

/**
 * Create a new version of an existing SOP
 */
export const createNewVersion = mutation({
  args: {
    previousSopId: v.id("sops"),
    editedBy: v.string(),
  },
  handler: async (ctx, args) => {
    const previousSop = await ctx.db.get(args.previousSopId);
    if (!previousSop) {
      throw new Error("Previous SOP not found");
    }

    const now = Date.now();

    // Create new version - exclude system fields
    const { _id, _creationTime, ...sopData } = previousSop;
    const newSopId = await ctx.db.insert("sops", {
      ...sopData,
      version: previousSop.version + 1,
      previousVersionId: args.previousSopId,
      status: "draft",
      generatedBy: args.editedBy,
      generatedAt: undefined,
      approvedAt: undefined,
      approvedBy: undefined,
      publishedAt: undefined,
      publishedBy: undefined,
      generationError: undefined,
      createdAt: now,
      updatedAt: now,
    });

    // Archive previous version
    await ctx.db.patch(args.previousSopId, {
      status: "archived",
      updatedAt: now,
    });

    return newSopId;
  },
});
