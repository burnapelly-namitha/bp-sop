import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List all assets for an ingest report
 */
export const listByReport = query({
  args: { ingestReportId: v.id("ingestReports") },
  handler: async (ctx, args) => {
    const assets = await ctx.db
      .query("ingestReportAssets")
      .withIndex("by_report", (q) => q.eq("ingestReportId", args.ingestReportId))
      .collect();

    return assets.sort((a, b) => a.pageNumber - b.pageNumber);
  },
});

/**
 * Get assets selected for SOP generation
 */
export const getSelectedForSOP = query({
  args: { ingestReportId: v.id("ingestReports") },
  handler: async (ctx, args) => {
    const assets = await ctx.db
      .query("ingestReportAssets")
      .withIndex("by_report", (q) => q.eq("ingestReportId", args.ingestReportId))
      .collect();

    return assets
      .filter((a) => a.status === "selected_for_sop")
      .sort((a, b) => a.pageNumber - b.pageNumber);
  },
});

/**
 * Get a single ingest report asset by ID
 */
export const get = query({
  args: { id: v.id("ingestReportAssets") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Batch create extracted assets (internal use)
 */
export const createBatch = internalMutation({
  args: {
    assets: v.array(
      v.object({
        ingestReportId: v.id("ingestReports"),
        pageNumber: v.number(),
        rawTitle: v.string(),
        rawManufacturer: v.optional(v.string()),
        suggestedName: v.string(),
        suggestedEquipmentClass: v.string(),
        suggestedManufacturer: v.string(),
        classificationConfidence: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const ids = [];

    for (const asset of args.assets) {
      const id = await ctx.db.insert("ingestReportAssets", {
        ...asset,
        status: "extracted",
        createdAt: now,
      });
      ids.push(id);
    }

    return ids;
  },
});

/**
 * Update asset with user corrections
 */
export const update = mutation({
  args: {
    id: v.id("ingestReportAssets"),
    finalName: v.optional(v.string()),
    finalEquipmentClass: v.optional(v.string()),
    finalManufacturer: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Asset not found");

    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined)
    );

    return await ctx.db.patch(id, filteredUpdates);
  },
});

/**
 * Set asset status (select for SOP, skip, etc.)
 */
export const setStatus = mutation({
  args: {
    id: v.id("ingestReportAssets"),
    status: v.union(
      v.literal("extracted"),
      v.literal("selected_for_sop"),
      v.literal("asset_created"),
      v.literal("skipped")
    ),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("Asset not found");

    return await ctx.db.patch(args.id, { status: args.status });
  },
});

/**
 * Toggle SOP selection for an asset (no limit)
 */
export const toggleSOPSelection = mutation({
  args: {
    id: v.id("ingestReportAssets"),
  },
  handler: async (ctx, args) => {
    const asset = await ctx.db.get(args.id);
    if (!asset) throw new Error("Asset not found");

    // If currently selected, deselect
    if (asset.status === "selected_for_sop") {
      return await ctx.db.patch(args.id, { status: "extracted" });
    }

    return await ctx.db.patch(args.id, { status: "selected_for_sop" });
  },
});

/**
 * Select or deselect all assets for SOP generation
 */
export const selectAll = mutation({
  args: {
    ingestReportId: v.id("ingestReports"),
    select: v.boolean(),
  },
  handler: async (ctx, args) => {
    const allAssets = await ctx.db
      .query("ingestReportAssets")
      .withIndex("by_report", (q) => q.eq("ingestReportId", args.ingestReportId))
      .collect();

    const newStatus = args.select ? "selected_for_sop" : "extracted";

    for (const asset of allAssets) {
      // Only update assets that aren't already created
      if (asset.status !== "asset_created") {
        await ctx.db.patch(asset._id, { status: newStatus });
      }
    }

    return { updated: allAssets.length };
  },
});

/**
 * Create actual assets from selected ingest report assets
 */
export const createActualAssets = mutation({
  args: {
    ingestReportId: v.id("ingestReports"),
  },
  handler: async (ctx, args) => {
    // Get the report to find the associated site
    const report = await ctx.db.get(args.ingestReportId);
    if (!report) throw new Error("Report not found");
    if (!report.siteId) throw new Error("Report has no associated site");

    // Get selected assets
    const selectedAssets = await ctx.db
      .query("ingestReportAssets")
      .withIndex("by_report", (q) => q.eq("ingestReportId", args.ingestReportId))
      .collect();

    const toCreate = selectedAssets.filter(
      (a) => a.status === "selected_for_sop"
    );

    if (toCreate.length === 0) {
      throw new Error("No assets selected for SOP generation");
    }

    const now = Date.now();
    const createdAssetIds = [];

    for (const ingestAsset of toCreate) {
      // Determine final values (user edits or AI suggestions)
      const name = ingestAsset.finalName || ingestAsset.suggestedName;
      const equipmentClass =
        ingestAsset.finalEquipmentClass || ingestAsset.suggestedEquipmentClass;
      const manufacturer =
        ingestAsset.finalManufacturer || ingestAsset.suggestedManufacturer;

      // Generate asset tag
      const assetTag = `ING-${Date.now()}-${ingestAsset.pageNumber}`;

      // Create the actual asset
      const assetId = await ctx.db.insert("assets", {
        siteId: report.siteId,
        name,
        assetTag,
        equipmentClass,
        manufacturer,
        model: "Unknown", // From ingest, model is often not available
        serialNumber: `SN-${Date.now()}`,
        installDate: new Date().toISOString().split("T")[0],
        hazardClasses: getDefaultHazardClasses(equipmentClass),
        criticalityTier: "standard",
        operatingHours: 0,
        maxOperatingHours: 20000,
        cycles: 0,
        maxCycles: 50000,
        conditionIndicators: {
          vibrationLevel: 0,
          temperatureCelsius: 25,
          flowEfficiency: 100,
          motorCurrentDraw: 0,
          leakDetected: false,
        },
        status: "operational",
        createdAt: now,
        updatedAt: now,
      });

      // Update the ingest asset with the created asset ID
      await ctx.db.patch(ingestAsset._id, {
        status: "asset_created",
        createdAssetId: assetId,
      });

      createdAssetIds.push(assetId);
    }

    return createdAssetIds;
  },
});

// ==========================================================================
// HELPERS
// ==========================================================================

/**
 * Get default hazard classes based on equipment class
 */
function getDefaultHazardClasses(equipmentClass: string): string[] {
  const hazardMap: Record<string, string[]> = {
    fuel_dispenser: ["flammable", "electrical"],
    electrical_panel: ["electrical", "high_voltage"],
    hvac: ["electrical", "rotating_equipment"],
    pump: ["electrical", "rotating_equipment", "pressurized"],
    compressor: ["pressurized", "rotating_equipment", "noise"],
    generator: ["electrical", "flammable", "noise"],
    tank: ["flammable", "confined_space"],
    underground_storage_tank: ["flammable", "confined_space"],
    valve: ["pressurized"],
    meter: [],
    sensor: [],
    motor: ["electrical", "rotating_equipment"],
    transformer: ["electrical", "high_voltage"],
    other: [],
  };

  return hazardMap[equipmentClass] || [];
}
