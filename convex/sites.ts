import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List all sites
 */
export const list = query({
  args: {
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let sites;
    if (args.status) {
      const status = args.status;
      sites = await ctx.db
        .query("sites")
        .withIndex("by_status", (q) => q.eq("status", status))
        .collect();
    } else {
      sites = await ctx.db.query("sites").collect();
    }
    return sites.sort((a, b) => a.name.localeCompare(b.name));
  },
});

/**
 * Get a single site by ID
 */
export const get = query({
  args: { id: v.id("sites") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get a site by code
 */
export const getByCode = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("sites")
      .withIndex("by_code", (q) => q.eq("code", args.code))
      .unique();
  },
});

/**
 * Get sites by state
 */
export const getByState = query({
  args: { state: v.string() },
  handler: async (ctx, args) => {
    const allSites = await ctx.db.query("sites").collect();
    return allSites.filter((site) => site.location.state === args.state);
  },
});

/**
 * List sites with valid coordinates (for globe visualization)
 */
export const listWithCoordinates = query({
  handler: async (ctx) => {
    const sites = await ctx.db.query("sites").collect();
    return sites.filter((site) => site.location.coordinates);
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Create a new site
 */
export const create = mutation({
  args: {
    name: v.string(),
    code: v.string(),
    location: v.object({
      address: v.string(),
      city: v.string(),
      state: v.string(),
      country: v.string(),
      coordinates: v.optional(
        v.object({
          lat: v.number(),
          lng: v.number(),
        })
      ),
    }),
    climateZone: v.string(),
    operationalProfile: v.object({
      throughputTier: v.string(),
      operatingHours: v.string(),
      peakSeasons: v.array(v.string()),
    }),
    jurisdictions: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Check for duplicate code
    const existing = await ctx.db
      .query("sites")
      .withIndex("by_code", (q) => q.eq("code", args.code))
      .unique();

    if (existing) {
      throw new Error(`Site with code "${args.code}" already exists`);
    }

    return await ctx.db.insert("sites", {
      ...args,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Update a site
 */
export const update = mutation({
  args: {
    id: v.id("sites"),
    name: v.optional(v.string()),
    location: v.optional(
      v.object({
        address: v.string(),
        city: v.string(),
        state: v.string(),
        country: v.string(),
        coordinates: v.optional(
          v.object({
            lat: v.number(),
            lng: v.number(),
          })
        ),
      })
    ),
    climateZone: v.optional(v.string()),
    operationalProfile: v.optional(
      v.object({
        throughputTier: v.string(),
        operatingHours: v.string(),
        peakSeasons: v.array(v.string()),
      })
    ),
    jurisdictions: v.optional(v.array(v.string())),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    const existing = await ctx.db.get(id);
    if (!existing) {
      throw new Error("Site not found");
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
 * Delete a site
 */
export const remove = mutation({
  args: { id: v.id("sites") },
  handler: async (ctx, args) => {
    // Check for associated assets
    const assets = await ctx.db
      .query("assets")
      .withIndex("by_site", (q) => q.eq("siteId", args.id))
      .first();

    if (assets) {
      throw new Error(
        "Cannot delete site with associated assets. Please remove assets first."
      );
    }

    return await ctx.db.delete(args.id);
  },
});
