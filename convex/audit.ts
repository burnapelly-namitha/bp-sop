import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List audit trail entries for a resource
 */
export const listByResource = query({
  args: {
    resourceType: v.string(),
    resourceId: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;
    const entries = await ctx.db
      .query("auditTrail")
      .withIndex("by_resource", (q) =>
        q.eq("resourceType", args.resourceType).eq("resourceId", args.resourceId)
      )
      .order("desc")
      .take(limit);

    return entries;
  },
});

/**
 * List recent audit entries
 */
export const listRecent = query({
  args: {
    limit: v.optional(v.number()),
    eventType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;

    if (args.eventType) {
      const eventType = args.eventType;
      return await ctx.db
        .query("auditTrail")
        .withIndex("by_event_type", (q) => q.eq("eventType", eventType))
        .order("desc")
        .take(limit);
    }

    return await ctx.db
      .query("auditTrail")
      .withIndex("by_timestamp")
      .order("desc")
      .take(limit);
  },
});

/**
 * List audit entries by actor
 */
export const listByActor = query({
  args: {
    actorId: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;
    return await ctx.db
      .query("auditTrail")
      .withIndex("by_actor", (q) => q.eq("actorId", args.actorId))
      .order("desc")
      .take(limit);
  },
});

/**
 * Search audit trail by time range
 */
export const searchByTimeRange = query({
  args: {
    startTime: v.number(),
    endTime: v.number(),
    resourceType: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;

    const entries = await ctx.db
      .query("auditTrail")
      .withIndex("by_timestamp")
      .order("desc")
      .take(limit * 2); // Get extra to filter

    const filtered = entries.filter(
      (entry) =>
        entry.timestamp >= args.startTime &&
        entry.timestamp <= args.endTime &&
        (!args.resourceType || entry.resourceType === args.resourceType)
    );

    return filtered.slice(0, limit);
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Log an audit event
 */
export const log = mutation({
  args: {
    eventType: v.string(),
    resourceType: v.string(),
    resourceId: v.string(),
    actorId: v.string(),
    actorRole: v.optional(v.string()),
    actorName: v.optional(v.string()),
    action: v.string(),
    previousState: v.optional(v.any()),
    newState: v.optional(v.any()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("auditTrail", {
      ...args,
      timestamp: Date.now(),
    });
  },
});

/**
 * Internal log function for system events
 */
export const logInternal = internalMutation({
  args: {
    eventType: v.string(),
    resourceType: v.string(),
    resourceId: v.string(),
    actorId: v.string(),
    actorRole: v.optional(v.string()),
    action: v.string(),
    previousState: v.optional(v.any()),
    newState: v.optional(v.any()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("auditTrail", {
      ...args,
      timestamp: Date.now(),
    });
  },
});

// ==========================================================================
// AUDIT EVENT TYPES
// ==========================================================================

export const AUDIT_EVENTS = {
  // SOP events
  SOP_CREATED: "sop_created",
  SOP_GENERATED: "sop_generated",
  SOP_GENERATION_FAILED: "sop_generation_failed",
  SOP_UPDATED: "sop_updated",
  SOP_STATUS_CHANGED: "sop_status_changed",
  SOP_APPROVED: "sop_approved",
  SOP_PUBLISHED: "sop_published",
  SOP_ARCHIVED: "sop_archived",

  // Review events
  REVIEW_CREATED: "review_created",
  REVIEW_ASSIGNED: "review_assigned",
  REVIEW_SUBMITTED: "review_submitted",
  REVIEW_SIGNED: "review_signed",

  // Document events
  DOCUMENT_UPLOADED: "document_uploaded",
  DOCUMENT_PROCESSED: "document_processed",
  DOCUMENT_DELETED: "document_deleted",

  // Asset events
  ASSET_CREATED: "asset_created",
  ASSET_UPDATED: "asset_updated",
  ASSET_DELETED: "asset_deleted",

  // Site events
  SITE_CREATED: "site_created",
  SITE_UPDATED: "site_updated",
  SITE_DELETED: "site_deleted",

  // User events
  USER_LOGIN: "user_login",
  USER_ROLE_CHANGED: "user_role_changed",

  // System events
  BATCH_STARTED: "batch_started",
  BATCH_COMPLETED: "batch_completed",
  BATCH_FAILED: "batch_failed",
} as const;
