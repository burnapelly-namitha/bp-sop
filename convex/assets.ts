import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// ==========================================================================
// VALIDATORS
// ==========================================================================

const statusValidator = v.union(
  v.literal("operational"),
  v.literal("warning"),
  v.literal("critical"),
  v.literal("offline")
);

const conditionIndicatorsValidator = v.object({
  vibrationLevel: v.optional(v.number()),
  temperatureCelsius: v.optional(v.number()),
  flowEfficiency: v.optional(v.number()),
  motorCurrentDraw: v.optional(v.number()),
  leakDetected: v.optional(v.boolean()),
});

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List all assets, optionally filtered by site
 */
export const list = query({
  args: {
    siteId: v.optional(v.id("sites")),
    equipmentClass: v.optional(v.string()),
    status: v.optional(statusValidator),
  },
  handler: async (ctx, args) => {
    let assets;

    if (args.siteId) {
      const siteId = args.siteId;
      assets = await ctx.db
        .query("assets")
        .withIndex("by_site", (q) => q.eq("siteId", siteId))
        .collect();
    } else if (args.equipmentClass) {
      const equipmentClass = args.equipmentClass;
      assets = await ctx.db
        .query("assets")
        .withIndex("by_equipment_class", (q) =>
          q.eq("equipmentClass", equipmentClass)
        )
        .collect();
    } else if (args.status) {
      const status = args.status;
      assets = await ctx.db
        .query("assets")
        .withIndex("by_status", (q) => q.eq("status", status))
        .collect();
    } else {
      assets = await ctx.db.query("assets").collect();
    }

    return assets.sort((a, b) => a.name.localeCompare(b.name));
  },
});

/**
 * Get a single asset by ID
 */
export const get = query({
  args: { id: v.id("assets") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get asset by asset tag
 */
export const getByAssetTag = query({
  args: { assetTag: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("assets")
      .withIndex("by_asset_tag", (q) => q.eq("assetTag", args.assetTag))
      .unique();
  },
});

/**
 * Get asset with site details
 */
export const getWithSite = query({
  args: { id: v.id("assets") },
  handler: async (ctx, args) => {
    const asset = await ctx.db.get(args.id);
    if (!asset) return null;

    const site = await ctx.db.get(asset.siteId);
    return { ...asset, site };
  },
});

/**
 * List assets for SOP generation (with site and task info)
 */
export const listForGeneration = query({
  args: {
    siteId: v.optional(v.id("sites")),
  },
  handler: async (ctx, args) => {
    let assets;
    if (args.siteId) {
      const siteId = args.siteId;
      assets = await ctx.db
        .query("assets")
        .withIndex("by_site", (q) => q.eq("siteId", siteId))
        .collect();
    } else {
      assets = await ctx.db.query("assets").collect();
    }

    // Enrich with site info
    const enrichedAssets = await Promise.all(
      assets.map(async (asset) => {
        const site = await ctx.db.get(asset.siteId);
        return {
          ...asset,
          siteName: site?.name || "Unknown Site",
          siteCode: site?.code || "N/A",
        };
      })
    );

    return enrichedAssets;
  },
});

/**
 * List assets with pagination and server-side filtering
 */
export const listPaginated = query({
  args: {
    siteId: v.optional(v.id("sites")),
    status: v.optional(statusValidator),
    limit: v.optional(v.number()),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;

    // Build the query based on filters
    let query;
    if (args.siteId && args.status) {
      // Both filters - use site index and filter status in memory
      const siteId = args.siteId;
      query = ctx.db
        .query("assets")
        .withIndex("by_site", (q) => q.eq("siteId", siteId));
    } else if (args.siteId) {
      const siteId = args.siteId;
      query = ctx.db
        .query("assets")
        .withIndex("by_site", (q) => q.eq("siteId", siteId));
    } else if (args.status) {
      const status = args.status;
      query = ctx.db
        .query("assets")
        .withIndex("by_status", (q) => q.eq("status", status));
    } else {
      query = ctx.db.query("assets");
    }

    // Apply pagination with explicit cursor handling
    const paginationOpts = args.cursor
      ? { numItems: limit, cursor: args.cursor }
      : { numItems: limit, cursor: null };
    const paginatedResult = await query.paginate(paginationOpts);

    // Apply secondary filter if needed (when filtering by both site and status)
    let assets = paginatedResult.page;
    if (args.siteId && args.status) {
      assets = assets.filter((asset) => asset.status === args.status);
    }

    // Batch fetch all unique sites for efficiency
    const siteIds = [...new Set(assets.map((a) => a.siteId))];
    const sites = await Promise.all(siteIds.map((id) => ctx.db.get(id)));
    const siteMap = new Map(siteIds.map((id, i) => [id, sites[i]]));

    // Enrich with site info
    const enrichedAssets = assets.map((asset) => {
      const site = siteMap.get(asset.siteId);
      return {
        ...asset,
        siteName: site?.name || "Unknown Site",
        siteCode: site?.code || "N/A",
      };
    });

    return {
      assets: enrichedAssets,
      nextCursor: paginatedResult.continueCursor,
      isDone: paginatedResult.isDone,
    };
  },
});

/**
 * Get asset counts by status (for stats)
 */
export const getStatusCounts = query({
  args: {
    siteId: v.optional(v.id("sites")),
  },
  handler: async (ctx, args) => {
    let assets;
    if (args.siteId) {
      const siteId = args.siteId;
      assets = await ctx.db
        .query("assets")
        .withIndex("by_site", (q) => q.eq("siteId", siteId))
        .collect();
    } else {
      assets = await ctx.db.query("assets").collect();
    }

    const counts = {
      total: assets.length,
      operational: 0,
      warning: 0,
      critical: 0,
      offline: 0,
    };

    for (const asset of assets) {
      if (asset.status in counts) {
        counts[asset.status as keyof typeof counts]++;
      }
    }

    return counts;
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Create a new asset
 */
export const create = mutation({
  args: {
    siteId: v.id("sites"),
    name: v.string(),
    assetTag: v.string(),
    equipmentClass: v.string(),
    manufacturer: v.string(),
    model: v.string(),
    serialNumber: v.string(),
    installDate: v.string(),
    warrantyExpiry: v.optional(v.string()),
    hazardClasses: v.array(v.string()),
    criticalityTier: v.string(),
    operatingHours: v.optional(v.number()),
    maxOperatingHours: v.optional(v.number()),
    cycles: v.optional(v.number()),
    maxCycles: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Verify site exists
    const site = await ctx.db.get(args.siteId);
    if (!site) {
      throw new Error("Site not found");
    }

    // Check for duplicate asset tag
    const existing = await ctx.db
      .query("assets")
      .withIndex("by_asset_tag", (q) => q.eq("assetTag", args.assetTag))
      .unique();

    if (existing) {
      throw new Error(`Asset with tag "${args.assetTag}" already exists`);
    }

    return await ctx.db.insert("assets", {
      ...args,
      operatingHours: args.operatingHours ?? Math.floor(Math.random() * 15000) + 500,
      maxOperatingHours: args.maxOperatingHours ?? 20000,
      cycles: args.cycles ?? Math.floor(Math.random() * 40000) + 5000,
      maxCycles: args.maxCycles ?? 50000,
      conditionIndicators: {
        vibrationLevel: Math.floor(Math.random() * 100),
        temperatureCelsius: Math.floor(Math.random() * 40) + 30,
        flowEfficiency: Math.floor(Math.random() * 20) + 80,
        motorCurrentDraw: Math.floor(Math.random() * 10) + 5,
        leakDetected: Math.random() > 0.95,
      },
      status: "operational",
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Update an asset
 */
export const update = mutation({
  args: {
    id: v.id("assets"),
    name: v.optional(v.string()),
    equipmentClass: v.optional(v.string()),
    manufacturer: v.optional(v.string()),
    model: v.optional(v.string()),
    hazardClasses: v.optional(v.array(v.string())),
    criticalityTier: v.optional(v.string()),
    operatingHours: v.optional(v.number()),
    cycles: v.optional(v.number()),
    lastServiceDate: v.optional(v.string()),
    nextServiceDate: v.optional(v.string()),
    conditionIndicators: v.optional(conditionIndicatorsValidator),
    status: v.optional(statusValidator),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    const existing = await ctx.db.get(id);
    if (!existing) {
      throw new Error("Asset not found");
    }

    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined)
    );

    return await ctx.db.patch(id, {
      ...filteredUpdates,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Delete an asset
 */
export const remove = mutation({
  args: { id: v.id("assets") },
  handler: async (ctx, args) => {
    // Check for associated SOPs
    const sops = await ctx.db
      .query("sops")
      .withIndex("by_asset", (q) => q.eq("assetId", args.id))
      .first();

    if (sops) {
      throw new Error(
        "Cannot delete asset with associated SOPs. Please archive SOPs first."
      );
    }

    return await ctx.db.delete(args.id);
  },
});

/**
 * Update condition indicators (for real-time monitoring)
 */
export const updateConditions = mutation({
  args: {
    id: v.id("assets"),
    conditionIndicators: conditionIndicatorsValidator,
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) {
      throw new Error("Asset not found");
    }

    // Merge with existing indicators
    const mergedIndicators = {
      ...existing.conditionIndicators,
      ...args.conditionIndicators,
    };

    // Auto-update status based on conditions
    let status = existing.status;
    if (mergedIndicators.leakDetected) {
      status = "critical";
    } else if (
      (mergedIndicators.vibrationLevel && mergedIndicators.vibrationLevel > 80) ||
      (mergedIndicators.temperatureCelsius && mergedIndicators.temperatureCelsius > 60)
    ) {
      status = "warning";
    }

    return await ctx.db.patch(args.id, {
      conditionIndicators: mergedIndicators,
      status,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Recalculate statuses for all assets based on condition indicators
 * This is useful after seeding to create varied statuses
 */
export const recalculateStatuses = mutation({
  handler: async (ctx) => {
    const assets = await ctx.db.query("assets").collect();
    let updated = { operational: 0, warning: 0, critical: 0, offline: 0 };

    for (const asset of assets) {
      const indicators = asset.conditionIndicators || {};
      let newStatus: "operational" | "warning" | "critical" | "offline" = "operational";

      // Determine status based on conditions
      if (indicators.leakDetected) {
        newStatus = "critical";
      } else if (
        (indicators.vibrationLevel && indicators.vibrationLevel > 85) ||
        (indicators.temperatureCelsius && indicators.temperatureCelsius > 65)
      ) {
        newStatus = "critical";
      } else if (
        (indicators.vibrationLevel && indicators.vibrationLevel > 70) ||
        (indicators.temperatureCelsius && indicators.temperatureCelsius > 55) ||
        (indicators.flowEfficiency && indicators.flowEfficiency < 85)
      ) {
        newStatus = "warning";
      } else if (
        asset.operatingHours > asset.maxOperatingHours * 0.95 ||
        asset.cycles > asset.maxCycles * 0.95
      ) {
        newStatus = "warning";
      }

      // Randomly set some assets to offline (about 2%)
      if (Math.random() < 0.02) {
        newStatus = "offline";
      }

      if (newStatus !== asset.status) {
        await ctx.db.patch(asset._id, {
          status: newStatus,
          updatedAt: Date.now(),
        });
      }
      updated[newStatus]++;
    }

    return {
      message: "Status recalculation complete",
      counts: updated,
      total: assets.length,
    };
  },
});
