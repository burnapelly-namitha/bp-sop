import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Query to list all inventory items
export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("inventory_items")
      .order("desc")
      .collect();
  },
});

// Query to get a single inventory item by ID
export const get = query({
  args: { id: v.id("inventory_items") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Mutation to create a new inventory item with placeholder metrics
export const create = mutation({
  args: {
    name: v.string(),
    partNumber: v.string(),
    category: v.optional(v.string()),
    location: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    
    // Generate placeholder metrics for demo
    const riskLevels = ["low", "medium", "high"] as const;
    const statuses = ["operational", "warning", "critical"] as const;
    
    return await ctx.db.insert("inventory_items", {
      name: args.name,
      partNumber: args.partNumber,
      category: args.category,
      location: args.location,
      
      // Placeholder status and risk
      status: statuses[Math.floor(Math.random() * 3)],
      riskLevel: riskLevels[Math.floor(Math.random() * 3)],
      
      // Placeholder OEM Metrics
      operatingHours: Math.floor(Math.random() * 15000) + 500,
      maxOperatingHours: 20000,
      cycles: Math.floor(Math.random() * 40000) + 5000,
      maxCycles: 50000,
      throughputLiters: Math.floor(Math.random() * 4000000) + 500000,
      maxThroughputLiters: 5000000,
      lastServiceDate: "2024-11-15",
      nextServiceDate: "2025-05-15",
      
      // Placeholder Operator Metrics
      mtbf: Math.floor(Math.random() * 3000) + 1500,
      mtbr: Math.floor(Math.random() * 500) + 200,
      
      // Placeholder Condition Indicators
      vibrationLevel: Math.floor(Math.random() * 100),
      temperatureCelsius: Math.floor(Math.random() * 40) + 30,
      flowEfficiency: Math.floor(Math.random() * 20) + 80,
      motorCurrentDraw: Math.floor(Math.random() * 10) + 5,
      leakDetected: Math.random() > 0.9,
      
      // Placeholder Asset Info
      manufacturer: "Gilbarco Veeder-Root",
      model: "Encore 700 S",
      serialNumber: `SN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      installDate: "2020-03-15",
      warrantyExpiry: "2025-03-15",
      
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Mutation to update an inventory item
export const update = mutation({
  args: {
    id: v.id("inventory_items"),
    name: v.optional(v.string()),
    partNumber: v.optional(v.string()),
    category: v.optional(v.string()),
    location: v.optional(v.string()),
    status: v.optional(v.union(
      v.literal("operational"),
      v.literal("warning"),
      v.literal("critical"),
      v.literal("offline")
    )),
    riskLevel: v.optional(v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high")
    )),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    const existing = await ctx.db.get(id);
    if (!existing) {
      throw new Error("Inventory item not found");
    }
    
    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    );
    
    return await ctx.db.patch(id, {
      ...filteredUpdates,
      updatedAt: Date.now(),
    });
  },
});

// Mutation to delete an inventory item
export const remove = mutation({
  args: { id: v.id("inventory_items") },
  handler: async (ctx, args) => {
    return await ctx.db.delete(args.id);
  },
});
