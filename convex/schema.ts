import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// ============================================================================
// SHARED VALIDATORS
// ============================================================================

const statusValidator = v.union(
  v.literal("operational"),
  v.literal("warning"),
  v.literal("critical"),
  v.literal("offline")
);

const riskTierValidator = v.union(
  v.literal("HIGH"),
  v.literal("MEDIUM"),
  v.literal("LOW")
);

const sopStatusValidator = v.union(
  v.literal("draft"),
  v.literal("generating"),
  v.literal("generation_failed"),
  v.literal("safety_review"),
  v.literal("sme_review"),
  v.literal("ehs_review"),
  v.literal("approved"),
  v.literal("published"),
  v.literal("archived")
);

const reviewDecisionValidator = v.union(
  v.literal("approved"),
  v.literal("approved_with_edits"),
  v.literal("major_revision"),
  v.literal("rejected")
);

// ============================================================================
// SCHEMA DEFINITION
// ============================================================================

export default defineSchema({
  // ==========================================================================
  // SITES - Geographic and operational context
  // ==========================================================================
  sites: defineTable({
    name: v.string(),
    code: v.string(), // e.g., "ATL-001"
    location: v.object({
      address: v.string(),
      city: v.string(),
      state: v.string(),
      country: v.string(),
      coordinates: v.optional(v.object({
        lat: v.number(),
        lng: v.number()
      })),
    }),
    climateZone: v.string(), // humid_subtropical, arid, temperate, etc.
    operationalProfile: v.object({
      throughputTier: v.string(), // high, medium, low
      operatingHours: v.string(), // 24/7, extended, standard
      peakSeasons: v.array(v.string()),
    }),
    jurisdictions: v.array(v.string()), // ["GA", "FEDERAL"]
    status: v.string(), // active, inactive, pending
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_state", ["location.state"])
    .index("by_status", ["status"]),

  // ==========================================================================
  // ASSETS - Equipment and machinery (extended from inventory_items)
  // ==========================================================================
  assets: defineTable({
    siteId: v.id("sites"),
    name: v.string(),
    assetTag: v.string(),
    equipmentClass: v.string(), // fuel_dispenser, electrical_panel, hvac, pump, etc.
    manufacturer: v.string(),
    model: v.string(),
    serialNumber: v.string(),
    installDate: v.string(),
    warrantyExpiry: v.optional(v.string()),

    // Risk and classification
    hazardClasses: v.array(v.string()), // flammable, electrical, confined_space, pressurized
    criticalityTier: v.string(), // critical, essential, standard

    // OEM Metrics
    operatingHours: v.number(),
    maxOperatingHours: v.number(),
    cycles: v.number(),
    maxCycles: v.number(),
    throughputLiters: v.optional(v.number()),
    maxThroughputLiters: v.optional(v.number()),
    lastServiceDate: v.optional(v.string()),
    nextServiceDate: v.optional(v.string()),

    // Operator Metrics
    mtbf: v.optional(v.number()), // Mean Time Between Failures (hours)
    mtbr: v.optional(v.number()), // Mean Time Between Repairs (hours)

    // Condition Indicators
    conditionIndicators: v.object({
      vibrationLevel: v.optional(v.number()), // 0-100 scale
      temperatureCelsius: v.optional(v.number()),
      flowEfficiency: v.optional(v.number()), // percentage
      motorCurrentDraw: v.optional(v.number()), // amps
      leakDetected: v.optional(v.boolean()),
    }),

    status: statusValidator,
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_site", ["siteId"])
    .index("by_equipment_class", ["equipmentClass"])
    .index("by_asset_tag", ["assetTag"])
    .index("by_status", ["status"]),

  // ==========================================================================
  // TASK TEMPLATES - Standardized maintenance tasks
  // ==========================================================================
  taskTemplates: defineTable({
    equipmentClass: v.string(),
    name: v.string(),
    description: v.string(),
    category: v.string(), // inspection, maintenance, repair, emergency
    defaultInterval: v.optional(v.string()), // weekly, monthly, quarterly, annually
    safetyTags: v.array(v.string()), // lockout_tagout, confined_space, hot_work, fall_protection
    estimatedDuration: v.optional(v.number()), // minutes
    requiredCertifications: v.array(v.string()),
    isSafetyCritical: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_equipment_class", ["equipmentClass"])
    .index("by_category", ["category"])
    .index("by_safety_critical", ["isSafetyCritical"]),

  // ==========================================================================
  // DOCUMENTS - OEM manuals, regulations, internal standards
  // ==========================================================================
  documents: defineTable({
    type: v.string(), // oem_manual, regulation, internal_standard
    name: v.string(),
    description: v.optional(v.string()),

    // Source metadata
    manufacturer: v.optional(v.string()),
    equipmentClasses: v.array(v.string()),
    jurisdiction: v.optional(v.string()),
    authority: v.optional(v.string()), // OSHA, EPA, state agency

    // Version control
    version: v.string(),
    effectiveDate: v.string(),
    expirationDate: v.optional(v.string()),

    // Storage
    fileId: v.optional(v.id("_storage")),
    fileName: v.string(),
    fileSize: v.number(),
    mimeType: v.string(),

    // Processing status
    processingStatus: v.string(), // pending, processing, indexed, failed
    chunkCount: v.optional(v.number()),
    lastProcessedAt: v.optional(v.number()),
    processingError: v.optional(v.string()),

    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_type", ["type"])
    .index("by_equipment_class", ["equipmentClasses"])
    .index("by_jurisdiction", ["jurisdiction"])
    .index("by_processing_status", ["processingStatus"]),

  // ==========================================================================
  // DOCUMENT CHUNKS - Vector-indexed content for RAG
  // ==========================================================================
  documentChunks: defineTable({
    documentId: v.id("documents"),
    chunkIndex: v.number(),
    content: v.string(),

    // Location in source document
    pageStart: v.optional(v.number()),
    pageEnd: v.optional(v.number()),
    sectionTitle: v.optional(v.string()),

    // Semantic metadata
    contentType: v.string(), // procedure, warning, specification, diagram_ref, regulation
    keywords: v.array(v.string()),

    // Vector embedding (stored as array of floats)
    embedding: v.optional(v.array(v.float64())),

    createdAt: v.number(),
  })
    .index("by_document", ["documentId"])
    .index("by_content_type", ["contentType"]),

  // ==========================================================================
  // SOPs - Standard Operating Procedures
  // ==========================================================================
  sops: defineTable({
    // Identity
    sopNumber: v.string(), // SOP-GA-ATL001-FD-INSP-001
    version: v.number(),
    previousVersionId: v.optional(v.id("sops")),

    // Context references
    siteId: v.id("sites"),
    assetId: v.id("assets"),
    taskTemplateId: v.id("taskTemplates"),

    // Classification
    riskTier: riskTierValidator,
    workflowTemplate: v.string(), // safety_critical, standard, expedited
    isSafetyCritical: v.boolean(),

    // Status
    status: sopStatusValidator,

    // Content (structured JSON)
    content: v.object({
      title: v.string(),
      purpose: v.string(),
      scope: v.string(),

      prerequisites: v.array(v.object({
        item: v.string(),
        category: v.string(), // certification, tool, ppe, condition
      })),

      ppe: v.array(v.object({
        item: v.string(),
        required: v.boolean(),
        specification: v.optional(v.string()),
      })),

      warnings: v.array(v.object({
        type: v.string(), // danger, warning, caution
        message: v.string(),
        citationId: v.optional(v.string()),
      })),

      steps: v.array(v.object({
        number: v.number(),
        instruction: v.string(),
        notes: v.optional(v.array(v.string())),
        warnings: v.optional(v.array(v.string())),
        checkpoints: v.optional(v.array(v.string())),
        citationIds: v.optional(v.array(v.string())),
        isSafetyCheckpoint: v.boolean(),
      })),

      emergencyProcedures: v.array(v.object({
        condition: v.string(),
        action: v.string(),
      })),

      references: v.array(v.object({
        id: v.string(),
        type: v.string(), // oem, regulation, internal
        source: v.string(),
        section: v.optional(v.string()),
        page: v.optional(v.number()),
      })),

      revisionHistory: v.array(v.object({
        version: v.number(),
        date: v.string(),
        author: v.string(),
        changes: v.string(),
      })),
    }),

    // Generation metadata
    generationJobId: v.optional(v.id("generationJobs")),
    generatedAt: v.optional(v.number()),
    generatedBy: v.string(),

    // Approval metadata
    approvedAt: v.optional(v.number()),
    approvedBy: v.optional(v.string()),
    publishedAt: v.optional(v.number()),
    publishedBy: v.optional(v.string()),
    nextReviewDate: v.optional(v.string()),

    // Error tracking
    generationError: v.optional(v.string()),

    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_sop_number", ["sopNumber"])
    .index("by_status", ["status"])
    .index("by_site", ["siteId"])
    .index("by_asset", ["assetId"])
    .index("by_risk_tier", ["riskTier"])
    .index("by_workflow", ["workflowTemplate"]),

  // ==========================================================================
  // SOP OUTPUTS - Generated output files (PDF, job aid, etc.)
  // ==========================================================================
  sopOutputs: defineTable({
    sopId: v.id("sops"),
    format: v.string(), // full_pdf, job_aid, checklist, mobile_html
    fileId: v.optional(v.id("_storage")),
    fileName: v.string(),
    fileSize: v.optional(v.number()),
    mimeType: v.string(),
    isDraft: v.boolean(), // true if SOP not yet approved
    generatedAt: v.number(),
  })
    .index("by_sop", ["sopId"])
    .index("by_format", ["format"]),

  // ==========================================================================
  // REVIEWS - Approval workflow tracking
  // ==========================================================================
  reviews: defineTable({
    sopId: v.id("sops"),
    sopVersion: v.number(),

    // Review stage
    stage: v.string(), // safety_review, sme_review, ehs_review
    stageOrder: v.number(), // 1, 2, 3 for ordering

    // Reviewer info
    reviewerRole: v.string(),
    reviewerId: v.string(),
    reviewerName: v.string(),
    reviewerEmail: v.optional(v.string()),

    // Decision
    decision: v.optional(reviewDecisionValidator),

    // Detailed feedback
    checklist: v.optional(v.array(v.object({
      item: v.string(),
      passed: v.boolean(),
      comment: v.optional(v.string()),
    }))),

    comments: v.optional(v.string()),

    stepFeedback: v.optional(v.array(v.object({
      stepNumber: v.number(),
      issue: v.string(),
      suggestion: v.optional(v.string()),
    }))),

    // Signature
    signature: v.optional(v.object({
      signedAt: v.number(),
      documentHash: v.string(),
      ipAddress: v.optional(v.string()),
    })),

    // Timing
    assignedAt: v.number(),
    dueAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),

    createdAt: v.number(),
  })
    .index("by_sop", ["sopId"])
    .index("by_reviewer", ["reviewerId"])
    .index("by_stage", ["stage"])
    .index("by_pending", ["decision"]),

  // ==========================================================================
  // AI DECISION LOGS - Full audit trail of AI decisions
  // ==========================================================================
  aiDecisionLogs: defineTable({
    sopId: v.id("sops"),

    // Agent context
    agentName: v.string(), // oem_extraction, regulatory_mapping, contextualization, draft_generation, qa_validation
    agentVersion: v.string(),

    // Decision details
    decisionType: v.string(), // classification, safety_enhancement, step_generation, warning_addition, citation_match
    decision: v.string(),
    rationale: v.string(),
    confidence: v.number(), // 0.0 - 1.0

    // Evidence
    evidenceIds: v.array(v.string()), // references to document chunks or citations
    evidenceSummary: v.string(),

    // Flags
    requiresHumanValidation: v.boolean(),
    validationReason: v.optional(v.string()),

    // Model metadata
    modelId: v.string(),
    promptVersion: v.string(),
    inputTokens: v.optional(v.number()),
    outputTokens: v.optional(v.number()),
    latencyMs: v.optional(v.number()),

    createdAt: v.number(),
  })
    .index("by_sop", ["sopId"])
    .index("by_agent", ["agentName"])
    .index("by_requires_validation", ["requiresHumanValidation"]),

  // ==========================================================================
  // GENERATION JOBS - Batch processing queue
  // ==========================================================================
  generationJobs: defineTable({
    // Job identity
    batchId: v.optional(v.string()),

    // Single job context (for non-batch)
    siteId: v.optional(v.id("sites")),
    assetId: v.optional(v.id("assets")),
    taskTemplateId: v.optional(v.id("taskTemplates")),

    // Batch scope (for batch jobs)
    siteIds: v.optional(v.array(v.id("sites"))),
    equipmentClasses: v.optional(v.array(v.string())),
    taskCategories: v.optional(v.array(v.string())),

    // Status
    status: v.string(), // queued, running, completed, failed, cancelled, paused

    // Progress tracking
    progress: v.object({
      total: v.number(),
      completed: v.number(),
      failed: v.number(),
      inProgress: v.number(),
    }),

    // Agent progress (for single jobs)
    agentProgress: v.optional(v.object({
      currentAgent: v.optional(v.string()),
      completedAgents: v.array(v.string()),
      agentTimings: v.optional(v.any()), // Record<string, number>
    })),

    // Results
    generatedSopIds: v.array(v.id("sops")),
    errors: v.array(v.object({
      assetId: v.optional(v.string()),
      taskId: v.optional(v.string()),
      error: v.string(),
      timestamp: v.number(),
    })),

    // Timing
    scheduledAt: v.optional(v.number()),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),

    // Capacity planning (for batch)
    estimatedReviewHours: v.optional(v.number()),
    projectedCompletionDate: v.optional(v.string()),

    // Pause reason
    pauseReason: v.optional(v.string()),

    createdBy: v.string(),
    createdAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_batch", ["batchId"])
    .index("by_created", ["createdAt"]),

  // ==========================================================================
  // AUDIT TRAIL - Immutable system events
  // ==========================================================================
  auditTrail: defineTable({
    // Event identity
    eventType: v.string(), // sop_created, sop_approved, review_submitted, status_changed, etc.

    // Context
    resourceType: v.string(), // sop, review, document, asset, site
    resourceId: v.string(),

    // Actor
    actorId: v.string(),
    actorRole: v.optional(v.string()),
    actorName: v.optional(v.string()),

    // Details
    action: v.string(),
    previousState: v.optional(v.any()),
    newState: v.optional(v.any()),
    metadata: v.optional(v.any()),

    // Timestamp
    timestamp: v.number(),
  })
    .index("by_resource", ["resourceType", "resourceId"])
    .index("by_actor", ["actorId"])
    .index("by_timestamp", ["timestamp"])
    .index("by_event_type", ["eventType"]),

  // ==========================================================================
  // CHAT CONVERSATIONS - AI assistant conversations
  // ==========================================================================
  chatConversations: defineTable({
    userId: v.string(),
    title: v.optional(v.string()),

    // Context
    contextType: v.optional(v.string()), // sop, asset, document
    contextId: v.optional(v.string()),

    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_context", ["contextType", "contextId"]),

  // ==========================================================================
  // CHAT MESSAGES - Individual messages in conversations
  // ==========================================================================
  chatMessages: defineTable({
    conversationId: v.id("chatConversations"),
    role: v.string(), // user, assistant, system
    content: v.string(),

    // Citations from RAG
    citations: v.optional(v.array(v.object({
      documentId: v.string(),
      chunkId: v.optional(v.string()),
      page: v.optional(v.number()),
      section: v.optional(v.string()),
      snippet: v.string(),
    }))),

    // Metadata
    modelId: v.optional(v.string()),
    inputTokens: v.optional(v.number()),
    outputTokens: v.optional(v.number()),

    createdAt: v.number(),
  })
    .index("by_conversation", ["conversationId"]),

  // ==========================================================================
  // INGEST REPORTS - Utility report ingestion tracking
  // ==========================================================================
  ingestReports: defineTable({
    name: v.string(),

    // File info
    fileId: v.id("_storage"),
    fileName: v.string(),
    fileSize: v.number(),
    totalPages: v.number(),

    // Extracted site info (from page 1)
    extractedAddress: v.optional(v.object({
      raw: v.string(),
      parsed: v.object({
        address: v.string(),
        city: v.string(),
        state: v.string(),
        country: v.string(),
        zipCode: v.optional(v.string()),
      }),
      confidence: v.number(),
    })),

    // Associated site (set after user verification)
    siteId: v.optional(v.id("sites")),
    siteCreatedFromIngest: v.boolean(),

    // Processing status
    status: v.union(
      v.literal("uploaded"),
      v.literal("extracting_address"),
      v.literal("pending_site_verification"),
      v.literal("extracting_assets"),
      v.literal("pending_asset_review"),
      v.literal("completed"),
      v.literal("failed")
    ),

    // Progress tracking
    progress: v.object({
      currentPage: v.number(),
      totalPages: v.number(),
      assetsExtracted: v.number(),
    }),

    // Error handling
    processingError: v.optional(v.string()),

    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_site", ["siteId"])
    .index("by_created", ["createdAt"]),

  // ==========================================================================
  // INGEST REPORT ASSETS - Extracted assets from utility reports
  // ==========================================================================
  ingestReportAssets: defineTable({
    ingestReportId: v.id("ingestReports"),
    pageNumber: v.number(),

    // Raw extraction
    rawTitle: v.string(),
    rawManufacturer: v.optional(v.string()),

    // AI-classified data
    suggestedName: v.string(),
    suggestedEquipmentClass: v.string(),
    suggestedManufacturer: v.string(),
    classificationConfidence: v.number(),

    // User-modified data (after review)
    finalName: v.optional(v.string()),
    finalEquipmentClass: v.optional(v.string()),
    finalManufacturer: v.optional(v.string()),

    // Status
    status: v.union(
      v.literal("extracted"),
      v.literal("selected_for_sop"),
      v.literal("asset_created"),
      v.literal("skipped")
    ),

    // Reference to created asset (if any)
    createdAssetId: v.optional(v.id("assets")),

    createdAt: v.number(),
  })
    .index("by_report", ["ingestReportId"])
    .index("by_status", ["status"]),

  // ==========================================================================
  // USERS - User profiles and roles
  // ==========================================================================
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.string(),
    role: v.string(), // admin, author, safety_specialist, sme, ehs_manager, viewer

    // Permissions
    permissions: v.optional(v.array(v.string())),

    // Preferences
    preferences: v.optional(v.object({
      defaultSiteId: v.optional(v.id("sites")),
      notifications: v.optional(v.boolean()),
      theme: v.optional(v.string()),
    })),

    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_email", ["email"])
    .index("by_role", ["role"]),

  // ==========================================================================
  // LEGACY: Inventory Items (kept for backward compatibility during migration)
  // ==========================================================================
  inventory_items: defineTable({
    name: v.string(),
    partNumber: v.string(),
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

    // OEM Metrics
    operatingHours: v.optional(v.number()),
    maxOperatingHours: v.optional(v.number()),
    cycles: v.optional(v.number()),
    maxCycles: v.optional(v.number()),
    throughputLiters: v.optional(v.number()),
    maxThroughputLiters: v.optional(v.number()),
    lastServiceDate: v.optional(v.string()),
    nextServiceDate: v.optional(v.string()),

    // Operator Metrics
    mtbf: v.optional(v.number()),
    mtbr: v.optional(v.number()),

    // Condition-Based Indicators
    vibrationLevel: v.optional(v.number()),
    temperatureCelsius: v.optional(v.number()),
    flowEfficiency: v.optional(v.number()),
    motorCurrentDraw: v.optional(v.number()),
    leakDetected: v.optional(v.boolean()),

    // Asset Info
    manufacturer: v.optional(v.string()),
    model: v.optional(v.string()),
    serialNumber: v.optional(v.string()),
    installDate: v.optional(v.string()),
    warrantyExpiry: v.optional(v.string()),

    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_partNumber", ["partNumber"])
    .index("by_status", ["status"])
    .index("by_riskLevel", ["riskLevel"])
    .index("by_createdAt", ["createdAt"]),
});
