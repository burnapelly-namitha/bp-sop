import { query, mutation, action, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

// ==========================================================================
// QUERIES
// ==========================================================================

/**
 * List all documents
 */
export const list = query({
  args: {
    type: v.optional(v.string()),
    processingStatus: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let documents;

    if (args.type) {
      const type = args.type;
      documents = await ctx.db
        .query("documents")
        .withIndex("by_type", (q) => q.eq("type", type))
        .collect();
    } else if (args.processingStatus) {
      const processingStatus = args.processingStatus;
      documents = await ctx.db
        .query("documents")
        .withIndex("by_processing_status", (q) =>
          q.eq("processingStatus", processingStatus)
        )
        .collect();
    } else {
      documents = await ctx.db.query("documents").collect();
    }

    return documents.sort((a, b) => b.createdAt - a.createdAt);
  },
});

/**
 * Get a single document by ID
 */
export const get = query({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get document with download URL
 */
export const getWithUrl = query({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    const document = await ctx.db.get(args.id);
    if (!document || !document.fileId) return null;

    const url = await ctx.storage.getUrl(document.fileId);
    return { ...document, url };
  },
});

/**
 * List documents by equipment class
 */
export const listByEquipmentClass = query({
  args: { equipmentClass: v.string() },
  handler: async (ctx, args) => {
    const allDocs = await ctx.db.query("documents").collect();
    return allDocs.filter((doc) =>
      doc.equipmentClasses.includes(args.equipmentClass)
    );
  },
});

/**
 * Get document chunks for a document
 */
export const getChunks = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("documentChunks")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .collect();
  },
});

// ==========================================================================
// MUTATIONS
// ==========================================================================

/**
 * Generate upload URL for document
 */
export const generateUploadUrl = mutation({
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Create a document record after upload
 */
export const create = mutation({
  args: {
    type: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    manufacturer: v.optional(v.string()),
    equipmentClasses: v.array(v.string()),
    jurisdiction: v.optional(v.string()),
    authority: v.optional(v.string()),
    version: v.string(),
    effectiveDate: v.string(),
    expirationDate: v.optional(v.string()),
    fileId: v.id("_storage"),
    fileName: v.string(),
    fileSize: v.number(),
    mimeType: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    return await ctx.db.insert("documents", {
      ...args,
      processingStatus: "pending",
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Update document processing status
 */
export const updateProcessingStatus = internalMutation({
  args: {
    id: v.id("documents"),
    status: v.string(),
    chunkCount: v.optional(v.number()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const updates: Record<string, unknown> = {
      processingStatus: args.status,
      updatedAt: Date.now(),
    };

    if (args.chunkCount !== undefined) {
      updates.chunkCount = args.chunkCount;
      updates.lastProcessedAt = Date.now();
    }

    if (args.error) {
      updates.processingError = args.error;
    }

    return await ctx.db.patch(args.id, updates);
  },
});

/**
 * Create document chunks
 */
export const createChunks = internalMutation({
  args: {
    chunks: v.array(
      v.object({
        documentId: v.id("documents"),
        chunkIndex: v.number(),
        content: v.string(),
        pageStart: v.optional(v.number()),
        pageEnd: v.optional(v.number()),
        sectionTitle: v.optional(v.string()),
        contentType: v.string(),
        keywords: v.array(v.string()),
        embedding: v.optional(v.array(v.float64())),
      })
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const ids = [];

    for (const chunk of args.chunks) {
      const id = await ctx.db.insert("documentChunks", {
        ...chunk,
        createdAt: now,
      });
      ids.push(id);
    }

    return ids;
  },
});

/**
 * Update a document
 */
export const update = mutation({
  args: {
    id: v.id("documents"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    equipmentClasses: v.optional(v.array(v.string())),
    version: v.optional(v.string()),
    effectiveDate: v.optional(v.string()),
    expirationDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    const existing = await ctx.db.get(id);
    if (!existing) {
      throw new Error("Document not found");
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
 * Delete a document and its chunks
 */
export const remove = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    const document = await ctx.db.get(args.id);
    if (!document) {
      throw new Error("Document not found");
    }

    // Delete associated chunks
    const chunks = await ctx.db
      .query("documentChunks")
      .withIndex("by_document", (q) => q.eq("documentId", args.id))
      .collect();

    for (const chunk of chunks) {
      await ctx.db.delete(chunk._id);
    }

    // Delete the file from storage
    if (document.fileId) {
      await ctx.storage.delete(document.fileId);
    }

    // Delete the document record
    return await ctx.db.delete(args.id);
  },
});

// ==========================================================================
// INTERNAL QUERIES (for actions)
// ==========================================================================

export const getInternal = query({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});
