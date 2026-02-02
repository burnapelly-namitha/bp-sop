import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// ============================================================================
// CHAT CONVERSATIONS & MESSAGES
// ============================================================================

/**
 * Create a new chat conversation
 */
export const createConversation = mutation({
  args: {
    userId: v.string(),
    contextType: v.optional(v.string()), // "sop", "asset", "generation"
    contextId: v.optional(v.string()),
    title: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    return await ctx.db.insert("chatConversations", {
      userId: args.userId,
      title: args.title,
      contextType: args.contextType,
      contextId: args.contextId,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Get or create a conversation for a specific context
 */
export const getOrCreateConversation = mutation({
  args: {
    userId: v.string(),
    contextType: v.optional(v.string()),
    contextId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Look for existing conversation with this context
    if (args.contextType && args.contextId) {
      const existing = await ctx.db
        .query("chatConversations")
        .withIndex("by_context", (q) =>
          q.eq("contextType", args.contextType).eq("contextId", args.contextId)
        )
        .filter((q) => q.eq(q.field("userId"), args.userId))
        .first();

      if (existing) {
        return existing._id;
      }
    }

    // Create new conversation
    const now = Date.now();
    return await ctx.db.insert("chatConversations", {
      userId: args.userId,
      contextType: args.contextType,
      contextId: args.contextId,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Add a message to a conversation
 */
export const addMessage = mutation({
  args: {
    conversationId: v.id("chatConversations"),
    role: v.string(), // "user" | "assistant" | "system"
    content: v.string(),
    citations: v.optional(
      v.array(
        v.object({
          documentId: v.string(),
          chunkId: v.optional(v.string()),
          page: v.optional(v.number()),
          section: v.optional(v.string()),
          snippet: v.string(),
        })
      )
    ),
    modelId: v.optional(v.string()),
    inputTokens: v.optional(v.number()),
    outputTokens: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Update conversation timestamp
    await ctx.db.patch(args.conversationId, { updatedAt: now });

    // Add the message
    return await ctx.db.insert("chatMessages", {
      conversationId: args.conversationId,
      role: args.role,
      content: args.content,
      citations: args.citations,
      modelId: args.modelId,
      inputTokens: args.inputTokens,
      outputTokens: args.outputTokens,
      createdAt: now,
    });
  },
});

/**
 * Get messages for a conversation
 */
export const getMessages = query({
  args: {
    conversationId: v.id("chatConversations"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;

    const messages = await ctx.db
      .query("chatMessages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .order("asc")
      .take(limit);

    return messages;
  },
});

/**
 * Get conversation by ID
 */
export const getConversation = query({
  args: {
    id: v.id("chatConversations"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get user's recent conversations
 */
export const getUserConversations = query({
  args: {
    userId: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 10;

    const conversations = await ctx.db
      .query("chatConversations")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(limit);

    return conversations;
  },
});

/**
 * Get SOP details for chat context
 */
export const getSopContext = query({
  args: {
    sopId: v.id("sops"),
  },
  handler: async (ctx, args) => {
    const sop = await ctx.db.get(args.sopId);
    if (!sop) return null;

    const [site, asset, task] = await Promise.all([
      ctx.db.get(sop.siteId),
      ctx.db.get(sop.assetId),
      ctx.db.get(sop.taskTemplateId),
    ]);

    return {
      sop: {
        sopNumber: sop.sopNumber,
        version: sop.version,
        status: sop.status,
        riskTier: sop.riskTier,
        content: sop.content,
      },
      site: site ? { name: site.name, location: site.location } : null,
      asset: asset
        ? {
            name: asset.name,
            equipmentClass: asset.equipmentClass,
            manufacturer: asset.manufacturer,
            model: asset.model,
          }
        : null,
      task: task
        ? {
            name: task.name,
            category: task.category,
            description: task.description,
          }
        : null,
    };
  },
});

/**
 * Search document chunks for RAG
 */
export const searchDocumentChunks = query({
  args: {
    query: v.string(),
    equipmentClass: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 5;

    // Get documents matching equipment class if specified
    let documents;
    const equipmentClass = args.equipmentClass;
    if (equipmentClass) {
      documents = await ctx.db
        .query("documents")
        .withIndex("by_processing_status", (q) => q.eq("processingStatus", "indexed"))
        .filter((q) =>
          q.or(
            q.eq(q.field("equipmentClasses"), [equipmentClass]),
            q.eq(q.field("type"), "regulation")
          )
        )
        .collect();
    } else {
      documents = await ctx.db
        .query("documents")
        .withIndex("by_processing_status", (q) => q.eq("processingStatus", "indexed"))
        .take(20);
    }

    if (documents.length === 0) {
      return [];
    }

    // Get chunks from these documents
    const chunks = [];
    for (const doc of documents) {
      const docChunks = await ctx.db
        .query("documentChunks")
        .withIndex("by_document", (q) => q.eq("documentId", doc._id))
        .take(limit);

      chunks.push(
        ...docChunks.map((chunk) => ({
          ...chunk,
          documentName: doc.name,
          documentType: doc.type,
        }))
      );
    }

    // Simple keyword matching (in production, use vector search)
    const queryWords = args.query.toLowerCase().split(/\s+/);
    const scored = chunks.map((chunk) => {
      const content = chunk.content.toLowerCase();
      const score = queryWords.reduce((acc, word) => {
        return acc + (content.includes(word) ? 1 : 0);
      }, 0);
      return { ...chunk, score };
    });

    return scored
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  },
});

/**
 * Get assets for generation context
 */
export const getAssetsForGeneration = query({
  args: {
    siteId: v.optional(v.id("sites")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 20;

    let assets;
    const siteId = args.siteId;
    if (siteId) {
      assets = await ctx.db
        .query("assets")
        .withIndex("by_site", (q) => q.eq("siteId", siteId))
        .take(limit);
    } else {
      assets = await ctx.db.query("assets").take(limit);
    }

    // Get site names
    const siteIds = [...new Set(assets.map((a) => a.siteId))];
    const sites = await Promise.all(siteIds.map((id) => ctx.db.get(id)));
    const siteMap = new Map(sites.filter(Boolean).map((s) => [s!._id, s!.name]));

    return assets.map((asset) => ({
      id: asset._id,
      name: asset.name,
      equipmentClass: asset.equipmentClass,
      manufacturer: asset.manufacturer,
      model: asset.model,
      status: asset.status,
      criticalityTier: asset.criticalityTier,
      siteName: siteMap.get(asset.siteId) || "Unknown",
    }));
  },
});

/**
 * Get task templates for generation context
 */
export const getTaskTemplatesForGeneration = query({
  args: {
    equipmentClass: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let tasks;
    const equipmentClass = args.equipmentClass;
    if (equipmentClass) {
      tasks = await ctx.db
        .query("taskTemplates")
        .withIndex("by_equipment_class", (q) =>
          q.eq("equipmentClass", equipmentClass)
        )
        .collect();
    } else {
      tasks = await ctx.db.query("taskTemplates").take(50);
    }

    return tasks.map((task) => ({
      id: task._id,
      name: task.name,
      description: task.description,
      category: task.category,
      equipmentClass: task.equipmentClass,
      isSafetyCritical: task.isSafetyCritical,
      estimatedDuration: task.estimatedDuration,
    }));
  },
});
