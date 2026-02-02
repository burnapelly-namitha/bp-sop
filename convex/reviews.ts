import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

// ==========================================================================
// VALIDATORS
// ==========================================================================

const reviewDecisionValidator = v.union(
  v.literal("approved"),
  v.literal("approved_with_edits"),
  v.literal("major_revision"),
  v.literal("rejected")
);

const checklistItemValidator = v.object({
  item: v.string(),
  passed: v.boolean(),
  comment: v.optional(v.string()),
});

const stepFeedbackValidator = v.object({
  stepNumber: v.number(),
  issue: v.string(),
  suggestion: v.optional(v.string()),
});

const signatureValidator = v.object({
  signedAt: v.number(),
  documentHash: v.string(),
  ipAddress: v.optional(v.string()),
});

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List all reviews for a SOP
 */
export const listBySop = query({
  args: { sopId: v.id("sops") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("reviews")
      .withIndex("by_sop", (q) => q.eq("sopId", args.sopId))
      .collect();
  },
});

/**
 * Get a single review by ID
 */
export const get = query({
  args: { id: v.id("reviews") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get pending reviews for a user
 */
export const getPendingForUser = query({
  args: { reviewerId: v.string() },
  handler: async (ctx, args) => {
    const allReviews = await ctx.db
      .query("reviews")
      .withIndex("by_reviewer", (q) => q.eq("reviewerId", args.reviewerId))
      .collect();

    // Filter to pending (no decision yet)
    return allReviews.filter((r) => !r.decision);
  },
});

/**
 * Get current review stage for a SOP
 */
export const getCurrentStage = query({
  args: { sopId: v.id("sops") },
  handler: async (ctx, args) => {
    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_sop", (q) => q.eq("sopId", args.sopId))
      .collect();

    // Find the current (incomplete) review
    const pendingReview = reviews.find((r) => !r.decision);
    if (pendingReview) {
      return pendingReview;
    }

    // All reviews complete, return the last one
    return reviews.sort((a, b) => b.stageOrder - a.stageOrder)[0] || null;
  },
});

/**
 * Count pending reviews by stage
 */
export const countPending = query({
  handler: async (ctx) => {
    const allReviews = await ctx.db.query("reviews").collect();
    const pending = allReviews.filter((r) => !r.decision);

    const counts: Record<string, number> = {
      safety_review: 0,
      sme_review: 0,
      ehs_review: 0,
    };

    for (const review of pending) {
      if (counts[review.stage] !== undefined) {
        counts[review.stage]++;
      }
    }

    return counts;
  },
});

/**
 * List all pending reviews with SOP details
 */
export const listPending = query({
  args: {
    stage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let reviews;
    if (args.stage) {
      const stage = args.stage;
      reviews = await ctx.db
        .query("reviews")
        .withIndex("by_stage", (q) => q.eq("stage", stage))
        .collect();
    } else {
      reviews = await ctx.db.query("reviews").collect();
    }

    // Filter to pending (no decision yet)
    const pending = reviews.filter((r) => !r.decision);

    // Enrich with SOP details
    const enrichedReviews = await Promise.all(
      pending.map(async (review) => {
        const sop = await ctx.db.get(review.sopId);
        return {
          ...review,
          sop: sop
            ? {
                sopNumber: sop.sopNumber,
                title: sop.content?.title || "Untitled",
                riskTier: sop.riskTier,
                status: sop.status,
              }
            : null,
        };
      })
    );

    return enrichedReviews.filter((r) => r.sop !== null);
  },
});

/**
 * Get review with SOP details
 */
export const getWithSop = query({
  args: { id: v.id("reviews") },
  handler: async (ctx, args) => {
    const review = await ctx.db.get(args.id);
    if (!review) return null;

    const sop = await ctx.db.get(review.sopId);
    if (!sop) return null;

    // Get site and asset info
    const site = await ctx.db.get(sop.siteId);
    const asset = await ctx.db.get(sop.assetId);

    return {
      ...review,
      sop: {
        ...sop,
        siteName: site?.name || "Unknown",
        siteCode: site?.code || "N/A",
        assetName: asset?.name || "Unknown",
        equipmentClass: asset?.equipmentClass || "N/A",
      },
    };
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Create a review for a SOP stage
 */
export const create = mutation({
  args: {
    sopId: v.id("sops"),
    stage: v.string(),
    stageOrder: v.number(),
    reviewerRole: v.string(),
    reviewerId: v.string(),
    reviewerName: v.string(),
    reviewerEmail: v.optional(v.string()),
    dueAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const sop = await ctx.db.get(args.sopId);
    if (!sop) {
      throw new Error("SOP not found");
    }

    const now = Date.now();

    return await ctx.db.insert("reviews", {
      ...args,
      sopVersion: sop.version,
      assignedAt: now,
      createdAt: now,
    });
  },
});

/**
 * Create workflow reviews based on template
 */
export const createWorkflow = mutation({
  args: {
    sopId: v.id("sops"),
    workflowTemplate: v.string(),
  },
  handler: async (ctx, args) => {
    const sop = await ctx.db.get(args.sopId);
    if (!sop) {
      throw new Error("SOP not found");
    }

    const now = Date.now();

    // Define stages based on workflow template
    const stages =
      args.workflowTemplate === "safety_critical"
        ? [
            { stage: "safety_review", order: 1, role: "safety_specialist" },
            { stage: "sme_review", order: 2, role: "sme" },
            { stage: "ehs_review", order: 3, role: "ehs_manager" },
          ]
        : args.workflowTemplate === "standard"
          ? [{ stage: "sme_review", order: 1, role: "sme" }]
          : [];

    const reviewIds = [];

    // Create first stage review (others created when previous approves)
    if (stages.length > 0) {
      const firstStage = stages[0];
      const reviewId = await ctx.db.insert("reviews", {
        sopId: args.sopId,
        sopVersion: sop.version,
        stage: firstStage.stage,
        stageOrder: firstStage.order,
        reviewerRole: firstStage.role,
        reviewerId: "pending_assignment",
        reviewerName: "Pending Assignment",
        assignedAt: now,
        createdAt: now,
      });
      reviewIds.push(reviewId);
    }

    return reviewIds;
  },
});

/**
 * Submit a review decision
 */
export const submit = mutation({
  args: {
    id: v.id("reviews"),
    decision: reviewDecisionValidator,
    checklist: v.optional(v.array(checklistItemValidator)),
    comments: v.optional(v.string()),
    stepFeedback: v.optional(v.array(stepFeedbackValidator)),
  },
  handler: async (ctx, args) => {
    const review = await ctx.db.get(args.id);
    if (!review) {
      throw new Error("Review not found");
    }

    if (review.decision) {
      throw new Error("Review has already been submitted");
    }

    const now = Date.now();

    // Update review
    await ctx.db.patch(args.id, {
      decision: args.decision,
      checklist: args.checklist,
      comments: args.comments,
      stepFeedback: args.stepFeedback,
      completedAt: now,
    });

    // Handle workflow progression based on decision
    const sop = await ctx.db.get(review.sopId);
    if (!sop) return;

    if (args.decision === "approved" || args.decision === "approved_with_edits") {
      // Progress to next stage
      const nextStatusMap: Record<string, string> = {
        safety_review: "sme_review",
        sme_review: "ehs_review",
        ehs_review: "approved",
      };

      const nextStatus = nextStatusMap[review.stage] || "approved";

      await ctx.db.patch(review.sopId, {
        status: nextStatus as never,
        updatedAt: now,
      });

      // Create next review if needed
      if (nextStatus !== "approved") {
        const nextStageMap: Record<string, { order: number; role: string }> = {
          sme_review: { order: 2, role: "sme" },
          ehs_review: { order: 3, role: "ehs_manager" },
        };

        const nextStage = nextStageMap[nextStatus];
        if (nextStage) {
          await ctx.db.insert("reviews", {
            sopId: review.sopId,
            sopVersion: sop.version,
            stage: nextStatus,
            stageOrder: nextStage.order,
            reviewerRole: nextStage.role,
            reviewerId: "pending_assignment",
            reviewerName: "Pending Assignment",
            assignedAt: now,
            createdAt: now,
          });
        }
      }
    } else if (args.decision === "major_revision") {
      // Return to draft
      await ctx.db.patch(review.sopId, {
        status: "draft",
        updatedAt: now,
      });
    } else if (args.decision === "rejected") {
      // Archive the SOP
      await ctx.db.patch(review.sopId, {
        status: "archived",
        updatedAt: now,
      });
    }

    return args.id;
  },
});

/**
 * Add signature to a review
 */
export const sign = mutation({
  args: {
    id: v.id("reviews"),
    documentHash: v.string(),
    ipAddress: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const review = await ctx.db.get(args.id);
    if (!review) {
      throw new Error("Review not found");
    }

    if (!review.decision) {
      throw new Error("Cannot sign before submitting decision");
    }

    if (review.signature) {
      throw new Error("Review has already been signed");
    }

    return await ctx.db.patch(args.id, {
      signature: {
        signedAt: Date.now(),
        documentHash: args.documentHash,
        ipAddress: args.ipAddress,
      },
    });
  },
});

/**
 * Assign a reviewer to a pending review
 */
export const assignReviewer = mutation({
  args: {
    id: v.id("reviews"),
    reviewerId: v.string(),
    reviewerName: v.string(),
    reviewerEmail: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const review = await ctx.db.get(args.id);
    if (!review) {
      throw new Error("Review not found");
    }

    if (review.decision) {
      throw new Error("Cannot reassign completed review");
    }

    return await ctx.db.patch(args.id, {
      reviewerId: args.reviewerId,
      reviewerName: args.reviewerName,
      reviewerEmail: args.reviewerEmail,
      assignedAt: Date.now(),
    });
  },
});
