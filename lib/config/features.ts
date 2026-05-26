// // ============================================================================
// // FEATURE CONFIGURATION - Centralized feature flags and settings
// // ============================================================================

// // ==========================================================================
// // FEATURE FLAGS
// // ==========================================================================

// export const FEATURES = {
//   // ==========================================================================
//   // AI CONFIGURATION
//   // ==========================================================================

//   /** AI provider to use */
//   aiProvider: "gemini" as const,

//   /** Model ID for text generation */
//   aiModel: "gemini-3-flash-preview",

//   /** Model ID for embeddings */
//   embeddingModel: "text-embedding-004",

//   /** Minimum confidence threshold for AI decisions */
//   confidenceThreshold: 0.8,

//   /** Temperature for generation (0.0 - 1.0) */
//   generationTemperature: 0.7,

//   /** Temperature for structured output (lower = more deterministic) */
//   structuredOutputTemperature: 0.3,

//   // ==========================================================================
//   // GENERATION PIPELINE
//   // ==========================================================================

//   /** Enable batch generation */
//   enableBatchGeneration: true,

//   /** Maximum SOPs in a single batch */
//   maxBatchSize: 100,

//   /** Default agent pipeline order */
//   defaultPipeline: [
//     "oem_extraction",
//     "regulatory_mapping",
//     "contextualization",
//     "draft_generation",
//     "qa_validation",
//   ] as const,

//   /** Pause batch if review queue exceeds this for HIGH risk */
//   reviewQueueThresholdHigh: 50,

//   /** Pause batch if review queue exceeds this for MEDIUM risk */
//   reviewQueueThresholdMedium: 100,

//   // ==========================================================================
//   // WORKFLOW CONFIGURATION
//   // ==========================================================================

//   /** Auto-publish LOW risk SOPs without review */
//   autoPublishLowRisk: false,

//   /** Require digital signatures for approval */
//   requireSignatures: true,

//   /** Allow approval with edits to proceed */
//   allowApprovalWithEdits: true,

//   /** Days until SOP review is due */
//   defaultReviewIntervalDays: 365,

//   /** SLA hours for safety review */
//   safetyReviewSlaHours: 48,

//   /** SLA hours for SME review */
//   smeReviewSlaHours: 48,

//   /** SLA hours for EHS review */
//   ehsReviewSlaHours: 24,

//   // ==========================================================================
//   // OUTPUT CONFIGURATION
//   // ==========================================================================

//   /** Enabled output formats */
//   enabledOutputFormats: ["full_pdf", "job_aid", "checklist", "mobile_html"] as const,

//   /** Show DRAFT watermark on unapproved SOPs */
//   draftWatermark: true,

//   /** Include citation appendix in PDF output */
//   includeCitationAppendix: true,

//   /** Include QR code linking to digital version */
//   includeQrCode: true,

//   // ==========================================================================
//   // DOCUMENT PROCESSING
//   // ==========================================================================

//   /** Maximum chunk size for document indexing */
//   maxChunkSize: 1000,

//   /** Overlap between chunks */
//   chunkOverlap: 100,

//   /** Maximum documents to retrieve per query */
//   maxRetrievalResults: 15,

//   /** Minimum similarity score for retrieval */
//   minSimilarityScore: 0.5,

//   // ==========================================================================
//   // CAPACITY PLANNING
//   // ==========================================================================

//   /** Default reviewer capacity (reviews per day) */
//   defaultReviewerCapacity: {
//     safety_specialist: 8,
//     sme: 12,
//     ehs_manager: 6,
//   } as const,

//   /** Working days per week for scheduling */
//   workingDaysPerWeek: 5,

//   // ==========================================================================
//   // UI CONFIGURATION
//   // ==========================================================================

//   /** Enable AI chat assistant */
//   enableChatAssistant: true,

//   /** Enable AI decision explorer */
//   enableDecisionExplorer: true,

//   /** Show real-time generation progress */
//   showGenerationProgress: true,

//   /** Maximum messages in chat history */
//   maxChatHistory: 50,

//   // ==========================================================================
//   // SECURITY CONFIGURATION
//   // ==========================================================================

//   /** Enable audit logging */
//   enableAuditLogging: true,

//   /** Retain audit logs for days */
//   auditLogRetentionDays: 2555, // ~7 years

//   /** Require MFA for EHS approval */
//   requireMfaForEhsApproval: false,
// } as const;

// // ==========================================================================
// // ROLE DEFINITIONS
// // ==========================================================================

// export const ROLES = {
//   ADMIN: "admin",
//   AUTHOR: "author",
//   SAFETY_SPECIALIST: "safety_specialist",
//   SME: "sme",
//   EHS_MANAGER: "ehs_manager",
//   VIEWER: "viewer",
// } as const;

// export type Role = (typeof ROLES)[keyof typeof ROLES];

// // ==========================================================================
// // PERMISSION DEFINITIONS
// // ==========================================================================

// export const PERMISSIONS = {
//   // SOP permissions
//   "sop:create": [ROLES.ADMIN, ROLES.AUTHOR],
//   "sop:read": [ROLES.ADMIN, ROLES.AUTHOR, ROLES.SAFETY_SPECIALIST, ROLES.SME, ROLES.EHS_MANAGER, ROLES.VIEWER],
//   "sop:edit": [ROLES.ADMIN, ROLES.AUTHOR],
//   "sop:delete": [ROLES.ADMIN],
//   "sop:generate": [ROLES.ADMIN, ROLES.AUTHOR],
//   "sop:approve:safety": [ROLES.ADMIN, ROLES.SAFETY_SPECIALIST],
//   "sop:approve:sme": [ROLES.ADMIN, ROLES.SME],
//   "sop:approve:ehs": [ROLES.ADMIN, ROLES.EHS_MANAGER],
//   "sop:publish": [ROLES.ADMIN, ROLES.EHS_MANAGER],

//   // Document permissions
//   "document:upload": [ROLES.ADMIN, ROLES.AUTHOR],
//   "document:read": [ROLES.ADMIN, ROLES.AUTHOR, ROLES.SAFETY_SPECIALIST, ROLES.SME, ROLES.EHS_MANAGER, ROLES.VIEWER],
//   "document:delete": [ROLES.ADMIN],

//   // Asset permissions
//   "asset:create": [ROLES.ADMIN, ROLES.AUTHOR],
//   "asset:read": [ROLES.ADMIN, ROLES.AUTHOR, ROLES.SAFETY_SPECIALIST, ROLES.SME, ROLES.EHS_MANAGER, ROLES.VIEWER],
//   "asset:edit": [ROLES.ADMIN, ROLES.AUTHOR],
//   "asset:delete": [ROLES.ADMIN],

//   // Site permissions
//   "site:create": [ROLES.ADMIN],
//   "site:read": [ROLES.ADMIN, ROLES.AUTHOR, ROLES.SAFETY_SPECIALIST, ROLES.SME, ROLES.EHS_MANAGER, ROLES.VIEWER],
//   "site:edit": [ROLES.ADMIN],
//   "site:delete": [ROLES.ADMIN],

//   // Batch permissions
//   "batch:create": [ROLES.ADMIN, ROLES.AUTHOR],
//   "batch:cancel": [ROLES.ADMIN],

//   // Admin permissions
//   "admin:users": [ROLES.ADMIN],
//   "admin:settings": [ROLES.ADMIN],
//   "admin:audit": [ROLES.ADMIN, ROLES.EHS_MANAGER],
// } as const;

// export type Permission = keyof typeof PERMISSIONS;

// /**
//  * Check if a role has a specific permission
//  */
// export function hasPermission(role: Role, permission: Permission): boolean {
//   const allowedRoles = PERMISSIONS[permission];
//   return allowedRoles.includes(role as never);
// }

// /**
//  * Get all permissions for a role
//  */
// export function getPermissionsForRole(role: Role): Permission[] {
//   return (Object.keys(PERMISSIONS) as Permission[]).filter((permission) =>
//     hasPermission(role, permission)
//   );
// }

// // ==========================================================================
// // ENVIRONMENT HELPERS
// // ==========================================================================

// /**
//  * Check if running in development mode
//  */
// export function isDevelopment(): boolean {
//   return process.env.NODE_ENV === "development";
// }

// /**
//  * Check if running in production mode
//  */
// export function isProduction(): boolean {
//   return process.env.NODE_ENV === "production";
// }

// /**
//  * Get feature value with optional override from environment
//  */
// export function getFeature<K extends keyof typeof FEATURES>(
//   key: K
// ): (typeof FEATURES)[K] {
//   // Could add environment variable overrides here
//   return FEATURES[key];
// }
