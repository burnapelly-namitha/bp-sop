import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List all task templates
 */
export const list = query({
  args: {
    equipmentClass: v.optional(v.string()),
    category: v.optional(v.string()),
    safetyCriticalOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let tasks;

    if (args.equipmentClass) {
      const equipmentClass = args.equipmentClass;
      tasks = await ctx.db
        .query("taskTemplates")
        .withIndex("by_equipment_class", (q) =>
          q.eq("equipmentClass", equipmentClass)
        )
        .collect();
    } else if (args.category) {
      const category = args.category;
      tasks = await ctx.db
        .query("taskTemplates")
        .withIndex("by_category", (q) => q.eq("category", category))
        .collect();
    } else if (args.safetyCriticalOnly) {
      tasks = await ctx.db
        .query("taskTemplates")
        .withIndex("by_safety_critical", (q) => q.eq("isSafetyCritical", true))
        .collect();
    } else {
      tasks = await ctx.db.query("taskTemplates").collect();
    }

    return tasks.sort((a, b) => a.name.localeCompare(b.name));
  },
});

/**
 * Get a single task template by ID
 */
export const get = query({
  args: { id: v.id("taskTemplates") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get task templates for an asset (based on equipment class)
 */
export const listForAsset = query({
  args: { assetId: v.id("assets") },
  handler: async (ctx, args) => {
    const asset = await ctx.db.get(args.assetId);
    if (!asset) return [];

    const tasks = await ctx.db
      .query("taskTemplates")
      .withIndex("by_equipment_class", (q) =>
        q.eq("equipmentClass", asset.equipmentClass)
      )
      .collect();

    // Sort safety-critical tasks first, then by name
    return tasks.sort((a, b) => {
      if (a.isSafetyCritical !== b.isSafetyCritical) {
        return a.isSafetyCritical ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Create a new task template
 */
export const create = mutation({
  args: {
    equipmentClass: v.string(),
    name: v.string(),
    description: v.string(),
    category: v.string(),
    defaultInterval: v.optional(v.string()),
    safetyTags: v.array(v.string()),
    estimatedDuration: v.optional(v.number()),
    requiredCertifications: v.array(v.string()),
    isSafetyCritical: v.boolean(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    return await ctx.db.insert("taskTemplates", {
      ...args,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Update a task template
 */
export const update = mutation({
  args: {
    id: v.id("taskTemplates"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    defaultInterval: v.optional(v.string()),
    safetyTags: v.optional(v.array(v.string())),
    estimatedDuration: v.optional(v.number()),
    requiredCertifications: v.optional(v.array(v.string())),
    isSafetyCritical: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    const existing = await ctx.db.get(id);
    if (!existing) {
      throw new Error("Task template not found");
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
 * Delete a task template
 */
export const remove = mutation({
  args: { id: v.id("taskTemplates") },
  handler: async (ctx, args) => {
    // Check for associated SOPs
    const sops = await ctx.db
      .query("sops")
      .filter((q) => q.eq(q.field("taskTemplateId"), args.id))
      .first();

    if (sops) {
      throw new Error(
        "Cannot delete task template with associated SOPs. Please archive SOPs first."
      );
    }

    return await ctx.db.delete(args.id);
  },
});

/**
 * Bulk create task templates (for seeding)
 */
export const bulkCreate = mutation({
  args: {
    templates: v.array(
      v.object({
        equipmentClass: v.string(),
        name: v.string(),
        description: v.string(),
        category: v.string(),
        defaultInterval: v.optional(v.string()),
        safetyTags: v.array(v.string()),
        estimatedDuration: v.optional(v.number()),
        requiredCertifications: v.array(v.string()),
        isSafetyCritical: v.boolean(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const ids = [];

    for (const template of args.templates) {
      const id = await ctx.db.insert("taskTemplates", {
        ...template,
        createdAt: now,
        updatedAt: now,
      });
      ids.push(id);
    }

    return ids;
  },
});
