// ============================================================================
// WORKFLOW ENGINE - State machine for SOP approval workflows
// ============================================================================

import type {
  WorkflowDefinition,
  WorkflowContext,
  WorkflowState,
  TransitionResult,
  WorkflowAction,
} from "./types";
import { WORKFLOWS, getWorkflowForRiskTier } from "./definitions";

// ==========================================================================
// WORKFLOW STATE MANAGEMENT
// ==========================================================================

/**
 * Get the current state of a workflow based on SOP and review data
 */
export function getWorkflowState(
  workflow: WorkflowDefinition,
  context: WorkflowContext
): WorkflowState {
  const { sopStatus, completedReviews } = context;

  // Map completed reviews to stages
  const completedStages = completedReviews
    .filter((r) => r.decision === "approved" || r.decision === "approved_with_edits")
    .map((r) => r.stage);

  // Determine current stage
  let currentStage: string | undefined;
  for (const stage of workflow.stages) {
    if (!completedStages.includes(stage.id)) {
      currentStage = stage.id;
      break;
    }
  }

  // Check if workflow is complete
  const allStagesComplete = workflow.stages.every((stage) =>
    completedStages.includes(stage.id)
  );

  // Check if can publish (all stages complete with signatures if required)
  const canPublish =
    allStagesComplete &&
    completedReviews.every(
      (r) =>
        (r.decision === "approved" || r.decision === "approved_with_edits") &&
        r.hasSiganture
    );

  // Determine next action
  let nextAction: WorkflowState["nextAction"];
  if (currentStage) {
    const stage = workflow.stages.find((s) => s.id === currentStage);
    if (stage) {
      nextAction = {
        stage: stage.id,
        requiredRole: stage.requiredRole,
        description: `${stage.name} required`,
      };
    }
  }

  return {
    currentStatus: sopStatus,
    currentStage,
    completedStages,
    isComplete: allStagesComplete,
    canPublish,
    nextAction,
  };
}

/**
 * Attempt to transition the workflow based on a trigger
 */
export function transitionWorkflow(
  workflow: WorkflowDefinition,
  context: WorkflowContext,
  trigger: "approve" | "reject" | "revision"
): TransitionResult {
  const currentStatus = context.sopStatus;

  // Find applicable transitions
  const applicableTransitions = workflow.transitions.filter(
    (t) =>
      (t.from === currentStatus || t.from === "*") &&
      t.trigger === trigger &&
      (!t.guard || t.guard(context))
  );

  if (applicableTransitions.length === 0) {
    return {
      success: false,
      error: `No valid transition from "${currentStatus}" with trigger "${trigger}"`,
    };
  }

  const transition = applicableTransitions[0];
  const newStatus = transition.to;
  const actions: WorkflowAction[] = [];

  // Determine if we're entering a review stage
  const newStage = workflow.stages.find((s) => s.id === newStatus);
  if (newStage) {
    actions.push({
      type: "create_review",
      payload: {
        stage: newStage.id,
        requiredRole: newStage.requiredRole,
        checklist: newStage.checklist,
        slaHours: newStage.slaHours,
      },
    });
  }

  // Log audit event
  actions.push({
    type: "log_audit",
    payload: {
      eventType: "workflow_transition",
      from: currentStatus,
      to: newStatus,
      trigger,
    },
  });

  // Send notification for new review stage
  if (newStage) {
    actions.push({
      type: "send_notification",
      payload: {
        type: "review_assigned",
        stage: newStage.id,
        requiredRole: newStage.requiredRole,
      },
    });
  }

  return {
    success: true,
    newStatus,
    newStage: newStage?.id,
    actions,
  };
}

/**
 * Check if a user can perform a specific action on the workflow
 */
export function canPerformAction(
  workflow: WorkflowDefinition,
  context: WorkflowContext,
  userRole: string,
  action: "approve" | "reject" | "revision"
): { allowed: boolean; reason?: string } {
  const state = getWorkflowState(workflow, context);

  // If workflow is complete, no more actions
  if (state.isComplete) {
    return { allowed: false, reason: "Workflow is already complete" };
  }

  // Check if user has the required role for current stage
  if (state.currentStage) {
    const stage = workflow.stages.find((s) => s.id === state.currentStage);
    if (stage && stage.requiredRole !== userRole && userRole !== "admin") {
      return {
        allowed: false,
        reason: `This stage requires ${stage.requiredRole} role`,
      };
    }
  }

  // Check if transition is possible
  const result = transitionWorkflow(workflow, context, action);
  if (!result.success) {
    return { allowed: false, reason: result.error };
  }

  return { allowed: true };
}

/**
 * Get the workflow status display info
 */
export function getWorkflowStatusInfo(
  workflow: WorkflowDefinition,
  context: WorkflowContext
): {
  status: string;
  label: string;
  color: "default" | "warning" | "success" | "destructive";
  progress: number;
} {
  const state = getWorkflowState(workflow, context);

  if (context.sopStatus === "draft") {
    return {
      status: "draft",
      label: "Draft",
      color: "default",
      progress: 0,
    };
  }

  if (context.sopStatus === "approved") {
    return {
      status: "approved",
      label: "Approved",
      color: "success",
      progress: 100,
    };
  }

  if (context.sopStatus === "published") {
    return {
      status: "published",
      label: "Published",
      color: "success",
      progress: 100,
    };
  }

  if (context.sopStatus === "archived") {
    return {
      status: "archived",
      label: "Rejected",
      color: "destructive",
      progress: 0,
    };
  }

  // In review
  const totalStages = workflow.stages.length;
  const completedStages = state.completedStages.length;
  const progress =
    totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;

  const currentStageName = state.currentStage
    ? workflow.stages.find((s) => s.id === state.currentStage)?.name || "Review"
    : "Review";

  return {
    status: context.sopStatus,
    label: currentStageName,
    color: "warning",
    progress,
  };
}

/**
 * Validate publish attempt for safety-critical SOPs
 */
export function validatePublish(
  workflow: WorkflowDefinition,
  context: WorkflowContext
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const state = getWorkflowState(workflow, context);

  // Check all stages are complete
  if (!state.isComplete) {
    const missingStages = workflow.stages
      .filter((s) => !state.completedStages.includes(s.id))
      .map((s) => s.name);
    errors.push(`Missing approvals: ${missingStages.join(", ")}`);
  }

  // Check all signatures are present
  const unsignedReviews = context.completedReviews.filter(
    (r) =>
      (r.decision === "approved" || r.decision === "approved_with_edits") &&
      !r.hasSiganture
  );
  if (unsignedReviews.length > 0) {
    const unsignedStages = unsignedReviews.map((r) => r.stage);
    errors.push(`Missing signatures: ${unsignedStages.join(", ")}`);
  }

  // Check no rejections
  const rejectedReviews = context.completedReviews.filter(
    (r) => r.decision === "rejected"
  );
  if (rejectedReviews.length > 0) {
    errors.push("SOP has been rejected and cannot be published");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ==========================================================================
// CONVENIENCE EXPORTS
// ==========================================================================

export { WORKFLOWS, getWorkflowForRiskTier };
