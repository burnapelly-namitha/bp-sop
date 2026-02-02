// ============================================================================
// WORKFLOW TYPES - Configurable approval workflow definitions
// ============================================================================

import type { RiskTier, ReviewDecision } from "../types/sop";

// ==========================================================================
// WORKFLOW DEFINITION TYPES
// ==========================================================================

/**
 * Checklist item for a review stage
 */
export interface ChecklistItem {
  /** Unique ID for this checklist item */
  id: string;
  /** Display text */
  text: string;
  /** Category for grouping */
  category: "safety" | "technical" | "compliance" | "quality" | "documentation";
  /** Whether this item is required to pass */
  required: boolean;
  /** Help text for reviewers */
  helpText?: string;
}

/**
 * A stage in the approval workflow
 */
export interface WorkflowStage {
  /** Unique stage ID */
  id: string;
  /** Display name */
  name: string;
  /** Description */
  description: string;
  /** Required role to complete this stage */
  requiredRole: string;
  /** Review checklist */
  checklist: ChecklistItem[];
  /** SLA for completion (in hours) */
  slaHours?: number;
  /** Condition for auto-advancing (skip this stage) */
  skipCondition?: (context: WorkflowContext) => boolean;
}

/**
 * A transition between workflow states
 */
export interface WorkflowTransition {
  /** Source state (or "*" for any) */
  from: string;
  /** Target state */
  to: string;
  /** Trigger for this transition */
  trigger: "approve" | "reject" | "revision" | "auto";
  /** Condition that must be true for transition */
  guard?: (context: WorkflowContext) => boolean;
}

/**
 * Complete workflow definition
 */
export interface WorkflowDefinition {
  /** Unique workflow ID */
  id: string;
  /** Display name */
  name: string;
  /** Description */
  description: string;
  /** Ordered list of stages */
  stages: WorkflowStage[];
  /** State transitions */
  transitions: WorkflowTransition[];
  /** Risk tiers this workflow applies to */
  applicableRiskTiers: RiskTier[];
}

/**
 * Context available during workflow evaluation
 */
export interface WorkflowContext {
  /** Current SOP status */
  sopStatus: string;
  /** SOP risk tier */
  riskTier: RiskTier;
  /** Whether SOP is safety critical */
  isSafetyCritical: boolean;
  /** Current review (if any) */
  currentReview?: {
    stage: string;
    decision?: ReviewDecision;
  };
  /** Completed reviews */
  completedReviews: Array<{
    stage: string;
    decision: ReviewDecision;
    hasSiganture: boolean;
  }>;
}

// ==========================================================================
// WORKFLOW STATE TYPES
// ==========================================================================

/**
 * Current state of a workflow instance
 */
export interface WorkflowState {
  /** Current status */
  currentStatus: string;
  /** Current stage (if in review) */
  currentStage?: string;
  /** Completed stages */
  completedStages: string[];
  /** Whether workflow is complete */
  isComplete: boolean;
  /** Whether workflow can be published */
  canPublish: boolean;
  /** Next action required */
  nextAction?: {
    stage: string;
    requiredRole: string;
    description: string;
  };
}

/**
 * Result of attempting a workflow transition
 */
export interface TransitionResult {
  /** Whether transition succeeded */
  success: boolean;
  /** New status after transition */
  newStatus?: string;
  /** New stage after transition */
  newStage?: string;
  /** Error message if failed */
  error?: string;
  /** Actions to take (e.g., create review, send notification) */
  actions?: WorkflowAction[];
}

/**
 * Action to take as result of workflow transition
 */
export interface WorkflowAction {
  type: "create_review" | "send_notification" | "update_status" | "log_audit";
  payload: Record<string, unknown>;
}
