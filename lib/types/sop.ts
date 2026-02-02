// ============================================================================
// SOP TYPES - Core type definitions for the SOP generation system
// ============================================================================

import { Id } from "@/convex/_generated/dataModel";

// ==========================================================================
// ENUMS AND CONSTANTS
// ==========================================================================

export const RISK_TIERS = ["HIGH", "MEDIUM", "LOW"] as const;
export type RiskTier = (typeof RISK_TIERS)[number];

export const SOP_STATUSES = [
  "draft",
  "generating",
  "generation_failed",
  "safety_review",
  "sme_review",
  "ehs_review",
  "approved",
  "published",
  "archived",
] as const;
export type SOPStatus = (typeof SOP_STATUSES)[number];

export const REVIEW_DECISIONS = [
  "approved",
  "approved_with_edits",
  "major_revision",
  "rejected",
] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export const ASSET_STATUSES = [
  "operational",
  "warning",
  "critical",
  "offline",
] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];

export const WORKFLOW_TEMPLATES = [
  "safety_critical",
  "standard",
  "expedited",
] as const;
export type WorkflowTemplate = (typeof WORKFLOW_TEMPLATES)[number];

export const DOCUMENT_TYPES = [
  "oem_manual",
  "regulation",
  "internal_standard",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const EQUIPMENT_CLASSES = [
  "fuel_dispenser",
  "electrical_panel",
  "hvac",
  "pump",
  "compressor",
  "generator",
  "tank",
  "valve",
  "meter",
  "other",
] as const;
export type EquipmentClass = (typeof EQUIPMENT_CLASSES)[number];

export const HAZARD_CLASSES = [
  "flammable",
  "electrical",
  "confined_space",
  "pressurized",
  "chemical",
  "fall_hazard",
  "rotating_equipment",
  "high_temperature",
] as const;
export type HazardClass = (typeof HAZARD_CLASSES)[number];

export const SAFETY_TAGS = [
  "lockout_tagout",
  "confined_space",
  "hot_work",
  "fall_protection",
  "respiratory_protection",
  "arc_flash",
  "chemical_handling",
] as const;
export type SafetyTag = (typeof SAFETY_TAGS)[number];

// ==========================================================================
// SITE TYPES
// ==========================================================================

export interface SiteLocation {
  address: string;
  city: string;
  state: string;
  country: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface OperationalProfile {
  throughputTier: "high" | "medium" | "low";
  operatingHours: "24/7" | "extended" | "standard";
  peakSeasons: string[];
}

export interface Site {
  _id: Id<"sites">;
  name: string;
  code: string;
  location: SiteLocation;
  climateZone: string;
  operationalProfile: OperationalProfile;
  jurisdictions: string[];
  status: string;
  createdAt: number;
  updatedAt: number;
}

// ==========================================================================
// ASSET TYPES
// ==========================================================================

export interface ConditionIndicators {
  vibrationLevel?: number;
  temperatureCelsius?: number;
  flowEfficiency?: number;
  motorCurrentDraw?: number;
  leakDetected?: boolean;
}

export interface Asset {
  _id: Id<"assets">;
  siteId: Id<"sites">;
  name: string;
  assetTag: string;
  equipmentClass: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  installDate: string;
  warrantyExpiry?: string;
  hazardClasses: string[];
  criticalityTier: string;
  operatingHours: number;
  maxOperatingHours: number;
  cycles: number;
  maxCycles: number;
  throughputLiters?: number;
  maxThroughputLiters?: number;
  lastServiceDate?: string;
  nextServiceDate?: string;
  mtbf?: number;
  mtbr?: number;
  conditionIndicators: ConditionIndicators;
  status: AssetStatus;
  createdAt: number;
  updatedAt: number;
}

// ==========================================================================
// TASK TEMPLATE TYPES
// ==========================================================================

export interface TaskTemplate {
  _id: Id<"taskTemplates">;
  equipmentClass: string;
  name: string;
  description: string;
  category: string;
  defaultInterval?: string;
  safetyTags: string[];
  estimatedDuration?: number;
  requiredCertifications: string[];
  isSafetyCritical: boolean;
  createdAt: number;
  updatedAt: number;
}

// ==========================================================================
// SOP CONTENT TYPES
// ==========================================================================

export interface SOPPrerequisite {
  item: string;
  category: "certification" | "tool" | "ppe" | "condition";
}

export interface SOPPPE {
  item: string;
  required: boolean;
  specification?: string;
}

export interface SOPWarning {
  type: "danger" | "warning" | "caution";
  message: string;
  citationId?: string;
}

export interface SOPStep {
  number: number;
  instruction: string;
  notes?: string[];
  warnings?: string[];
  checkpoints?: string[];
  citationIds: string[];
  isSafetyCheckpoint: boolean;
}

export interface SOPEmergencyProcedure {
  condition: string;
  action: string;
}

export interface SOPReference {
  id: string;
  type: "oem" | "regulation" | "internal";
  source: string;
  section: string;
  page?: number;
}

export interface SOPRevisionHistory {
  version: number;
  date: string;
  author: string;
  changes: string;
}

export interface SOPContent {
  title: string;
  purpose: string;
  scope: string;
  prerequisites: SOPPrerequisite[];
  ppe: SOPPPE[];
  warnings: SOPWarning[];
  steps: SOPStep[];
  emergencyProcedures: SOPEmergencyProcedure[];
  references: SOPReference[];
  revisionHistory: SOPRevisionHistory[];
}

export interface SOP {
  _id: Id<"sops">;
  sopNumber: string;
  version: number;
  previousVersionId?: Id<"sops">;
  siteId: Id<"sites">;
  assetId: Id<"assets">;
  taskTemplateId: Id<"taskTemplates">;
  riskTier: RiskTier;
  workflowTemplate: string;
  isSafetyCritical: boolean;
  status: SOPStatus;
  content: SOPContent;
  generationJobId?: Id<"generationJobs">;
  generatedAt?: number;
  generatedBy: string;
  approvedAt?: number;
  approvedBy?: string;
  publishedAt?: number;
  publishedBy?: string;
  nextReviewDate?: string;
  generationError?: string;
  createdAt: number;
  updatedAt: number;
}

// ==========================================================================
// REVIEW TYPES
// ==========================================================================

export interface ReviewChecklistItem {
  item: string;
  passed: boolean;
  comment?: string;
}

export interface StepFeedback {
  stepNumber: number;
  issue: string;
  suggestion?: string;
}

export interface ReviewSignature {
  signedAt: number;
  documentHash: string;
  ipAddress?: string;
}

export interface Review {
  _id: Id<"reviews">;
  sopId: Id<"sops">;
  sopVersion: number;
  stage: string;
  stageOrder: number;
  reviewerRole: string;
  reviewerId: string;
  reviewerName: string;
  reviewerEmail?: string;
  decision?: ReviewDecision;
  checklist?: ReviewChecklistItem[];
  comments?: string;
  stepFeedback?: StepFeedback[];
  signature?: ReviewSignature;
  assignedAt: number;
  dueAt?: number;
  completedAt?: number;
  createdAt: number;
}

// ==========================================================================
// DOCUMENT TYPES
// ==========================================================================

export interface Document {
  _id: Id<"documents">;
  type: DocumentType;
  name: string;
  description?: string;
  manufacturer?: string;
  equipmentClasses: string[];
  jurisdiction?: string;
  authority?: string;
  version: string;
  effectiveDate: string;
  expirationDate?: string;
  fileId?: Id<"_storage">;
  fileName: string;
  fileSize: number;
  mimeType: string;
  processingStatus: string;
  chunkCount?: number;
  lastProcessedAt?: number;
  processingError?: string;
  createdAt: number;
  updatedAt: number;
}

export interface DocumentChunk {
  _id: Id<"documentChunks">;
  documentId: Id<"documents">;
  chunkIndex: number;
  content: string;
  pageStart?: number;
  pageEnd?: number;
  sectionTitle?: string;
  contentType: string;
  keywords: string[];
  embedding?: number[];
  createdAt: number;
}

// ==========================================================================
// AI DECISION LOG TYPES
// ==========================================================================

export interface AIDecisionLog {
  _id: Id<"aiDecisionLogs">;
  sopId: Id<"sops">;
  agentName: string;
  agentVersion: string;
  decisionType: string;
  decision: string;
  rationale: string;
  confidence: number;
  evidenceIds: string[];
  evidenceSummary: string;
  requiresHumanValidation: boolean;
  validationReason?: string;
  modelId: string;
  promptVersion: string;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs?: number;
  createdAt: number;
}

// ==========================================================================
// GENERATION JOB TYPES
// ==========================================================================

export interface GenerationProgress {
  total: number;
  completed: number;
  failed: number;
  inProgress: number;
}

export interface AgentProgress {
  currentAgent?: string;
  completedAgents: string[];
  agentTimings?: Record<string, number>;
}

export interface GenerationError {
  assetId?: string;
  taskId?: string;
  error: string;
  timestamp: number;
}

export interface GenerationJob {
  _id: Id<"generationJobs">;
  batchId?: string;
  siteId?: Id<"sites">;
  assetId?: Id<"assets">;
  taskTemplateId?: Id<"taskTemplates">;
  siteIds?: Id<"sites">[];
  equipmentClasses?: string[];
  taskCategories?: string[];
  status: string;
  progress: GenerationProgress;
  agentProgress?: AgentProgress;
  generatedSopIds: Id<"sops">[];
  errors: GenerationError[];
  scheduledAt?: number;
  startedAt?: number;
  completedAt?: number;
  estimatedReviewHours?: number;
  projectedCompletionDate?: string;
  pauseReason?: string;
  createdBy: string;
  createdAt: number;
}

// ==========================================================================
// CLASSIFICATION TYPES
// ==========================================================================

export interface ClassificationResult {
  riskTier: RiskTier;
  workflowTemplate: WorkflowTemplate;
  tags: string[];
  rationale: string;
  confidence: number;
  matchedRuleIds: string[];
}

// ==========================================================================
// CITATION TYPES
// ==========================================================================

export interface Citation {
  id: string;
  documentId: string;
  chunkId?: string;
  page?: number;
  section?: string;
  snippet: string;
  confidence: number;
}

// ==========================================================================
// OUTPUT FORMAT TYPES
// ==========================================================================

export const OUTPUT_FORMATS = [
  "full_pdf",
  "job_aid",
  "checklist",
  "mobile_html",
] as const;
export type OutputFormat = (typeof OUTPUT_FORMATS)[number];

export interface SOPOutput {
  _id: Id<"sopOutputs">;
  sopId: Id<"sops">;
  format: OutputFormat;
  fileId?: Id<"_storage">;
  fileName: string;
  fileSize?: number;
  mimeType: string;
  isDraft: boolean;
  generatedAt: number;
}
