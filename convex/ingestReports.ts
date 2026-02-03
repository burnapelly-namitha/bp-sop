import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List all ingest reports
 */
export const list = query({
  args: {
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let reports;

    if (args.status) {
      reports = await ctx.db
        .query("ingestReports")
        .withIndex("by_status", (q) => q.eq("status", args.status as "uploaded" | "extracting_address" | "pending_site_verification" | "extracting_assets" | "pending_asset_review" | "completed" | "failed"))
        .collect();
    } else {
      reports = await ctx.db.query("ingestReports").collect();
    }

    return reports.sort((a, b) => b.createdAt - a.createdAt);
  },
});

/**
 * Get a single ingest report by ID
 */
export const get = query({
  args: { id: v.id("ingestReports") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get ingest report with file URL
 */
export const getWithUrl = query({
  args: { id: v.id("ingestReports") },
  handler: async (ctx, args) => {
    const report = await ctx.db.get(args.id);
    if (!report) return null;

    const url = await ctx.storage.getUrl(report.fileId);
    return { ...report, url };
  },
});

/**
 * Get ingest report with all associated data
 */
export const getWithAssets = query({
  args: { id: v.id("ingestReports") },
  handler: async (ctx, args) => {
    const report = await ctx.db.get(args.id);
    if (!report) return null;

    // Get associated site if any
    const site = report.siteId ? await ctx.db.get(report.siteId) : null;

    // Get all extracted assets
    const assets = await ctx.db
      .query("ingestReportAssets")
      .withIndex("by_report", (q) => q.eq("ingestReportId", args.id))
      .collect();

    return {
      ...report,
      site,
      assets: assets.sort((a, b) => a.pageNumber - b.pageNumber),
    };
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Generate upload URL for PDF
 */
export const generateUploadUrl = mutation({
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Create an ingest report record after upload
 */
export const create = mutation({
  args: {
    name: v.string(),
    fileId: v.id("_storage"),
    fileName: v.string(),
    fileSize: v.number(),
    totalPages: v.number(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    return await ctx.db.insert("ingestReports", {
      ...args,
      siteCreatedFromIngest: false,
      status: "uploaded",
      progress: {
        currentPage: 0,
        totalPages: args.totalPages,
        assetsExtracted: 0,
      },
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Update report status (internal use)
 */
export const updateStatus = internalMutation({
  args: {
    id: v.id("ingestReports"),
    status: v.string(),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const updates: Record<string, unknown> = {
      status: args.status,
      updatedAt: Date.now(),
    };

    if (args.error) {
      updates.processingError = args.error;
    }

    return await ctx.db.patch(args.id, updates);
  },
});

/**
 * Update extraction progress (internal use)
 */
export const updateProgress = internalMutation({
  args: {
    id: v.id("ingestReports"),
    currentPage: v.number(),
    assetsExtracted: v.number(),
  },
  handler: async (ctx, args) => {
    const report = await ctx.db.get(args.id);
    if (!report) throw new Error("Report not found");

    return await ctx.db.patch(args.id, {
      progress: {
        ...report.progress,
        currentPage: args.currentPage,
        assetsExtracted: args.assetsExtracted,
      },
      updatedAt: Date.now(),
    });
  },
});

/**
 * Store extracted address
 */
export const setExtractedAddress = internalMutation({
  args: {
    id: v.id("ingestReports"),
    extractedAddress: v.object({
      raw: v.string(),
      parsed: v.object({
        address: v.string(),
        city: v.string(),
        state: v.string(),
        country: v.string(),
        zipCode: v.optional(v.string()),
      }),
      confidence: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    return await ctx.db.patch(args.id, {
      extractedAddress: args.extractedAddress,
      status: "pending_site_verification",
      updatedAt: Date.now(),
    });
  },
});

/**
 * Associate a site with the report (user action)
 */
export const setSite = mutation({
  args: {
    id: v.id("ingestReports"),
    siteId: v.id("sites"),
    createdFromIngest: v.boolean(),
  },
  handler: async (ctx, args) => {
    const report = await ctx.db.get(args.id);
    if (!report) throw new Error("Report not found");

    // Verify site exists
    const site = await ctx.db.get(args.siteId);
    if (!site) throw new Error("Site not found");

    return await ctx.db.patch(args.id, {
      siteId: args.siteId,
      siteCreatedFromIngest: args.createdFromIngest,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Mark report as completed
 */
export const complete = mutation({
  args: { id: v.id("ingestReports") },
  handler: async (ctx, args) => {
    return await ctx.db.patch(args.id, {
      status: "completed",
      updatedAt: Date.now(),
    });
  },
});

/**
 * Delete an ingest report and its assets
 */
export const remove = mutation({
  args: { id: v.id("ingestReports") },
  handler: async (ctx, args) => {
    const report = await ctx.db.get(args.id);
    if (!report) throw new Error("Report not found");

    // Delete associated assets
    const assets = await ctx.db
      .query("ingestReportAssets")
      .withIndex("by_report", (q) => q.eq("ingestReportId", args.id))
      .collect();

    for (const asset of assets) {
      await ctx.db.delete(asset._id);
    }

    // Delete the file from storage
    await ctx.storage.delete(report.fileId);

    // Delete the report record
    return await ctx.db.delete(args.id);
  },
});
