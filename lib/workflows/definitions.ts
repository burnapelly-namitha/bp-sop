// ============================================================================
// WORKFLOW DEFINITIONS - Configurable approval workflows
// ============================================================================

import type { WorkflowDefinition, ChecklistItem } from "./types";

// ==========================================================================
// REVIEW CHECKLISTS
// ==========================================================================

export const SAFETY_CHECKLIST: ChecklistItem[] = [
  {
    id: "hazards_identified",
    text: "All hazards are properly identified and documented",
    category: "safety",
    required: true,
    helpText: "Verify all potential hazards from OEM manual and regulations are listed",
  },
  {
    id: "ppe_complete",
    text: "PPE requirements are complete and appropriate",
    category: "safety",
    required: true,
    helpText: "Check that all required PPE is listed with specifications",
  },
  {
    id: "warnings_present",
    text: "Safety warnings are present at critical steps",
    category: "safety",
    required: true,
    helpText: "Verify DANGER/WARNING/CAUTION callouts are appropriately placed",
  },
  {
    id: "lockout_tagout",
    text: "LOTO procedures are included (if applicable)",
    category: "safety",
    required: true,
    helpText: "Confirm lockout/tagout steps are documented for energy isolation",
  },
  {
    id: "emergency_procedures",
    text: "Emergency procedures are documented",
    category: "safety",
    required: true,
    helpText: "Check that emergency response steps are clear and complete",
  },
  {
    id: "escalation_path",
    text: "Escalation path is defined for safety concerns",
    category: "safety",
    required: true,
    helpText: "Verify who to contact if safety issues arise",
  },
  {
    id: "no_unsafe_shortcuts",
    text: "No unsafe shortcuts or workarounds are suggested",
    category: "safety",
    required: true,
    helpText: "Confirm all steps follow proper safety protocols",
  },
  {
    id: "safety_citations",
    text: "Safety requirements have valid citations",
    category: "compliance",
    required: true,
    helpText: "Verify safety items reference OEM or regulatory sources",
  },
];

export const SME_CHECKLIST: ChecklistItem[] = [
  {
    id: "technical_accuracy",
    text: "Technical steps are accurate and complete",
    category: "technical",
    required: true,
    helpText: "Verify steps match OEM procedures and best practices",
  },
  {
    id: "step_sequence",
    text: "Steps are in correct logical sequence",
    category: "technical",
    required: true,
    helpText: "Confirm the order of operations is correct",
  },
  {
    id: "tools_specified",
    text: "Required tools and equipment are specified",
    category: "technical",
    required: true,
    helpText: "Check that all necessary tools are listed in prerequisites",
  },
  {
    id: "oem_alignment",
    text: "Procedure aligns with OEM recommendations",
    category: "technical",
    required: true,
    helpText: "Verify steps match manufacturer guidelines",
  },
  {
    id: "specifications_correct",
    text: "Torque specs, measurements, and values are correct",
    category: "technical",
    required: true,
    helpText: "Confirm all numerical values match OEM specifications",
  },
  {
    id: "checkpoints_appropriate",
    text: "Quality checkpoints are appropriately placed",
    category: "quality",
    required: false,
    helpText: "Verify inspection points are at critical steps",
  },
  {
    id: "troubleshooting_included",
    text: "Common issues and troubleshooting are addressed",
    category: "technical",
    required: false,
    helpText: "Check for guidance on common problems",
  },
  {
    id: "citations_valid",
    text: "OEM citations are valid and accessible",
    category: "documentation",
    required: true,
    helpText: "Verify referenced documents and page numbers are correct",
  },
];

export const EHS_CHECKLIST: ChecklistItem[] = [
  {
    id: "regulatory_compliance",
    text: "Procedure complies with applicable regulations",
    category: "compliance",
    required: true,
    helpText: "Verify OSHA, EPA, and state requirements are met",
  },
  {
    id: "risk_tier_appropriate",
    text: "Risk tier classification is appropriate",
    category: "compliance",
    required: true,
    helpText: "Confirm the HIGH/MEDIUM/LOW classification is correct",
  },
  {
    id: "permits_identified",
    text: "Required permits are identified",
    category: "compliance",
    required: true,
    helpText: "Check for hot work, confined space, or other permit requirements",
  },
  {
    id: "training_requirements",
    text: "Training requirements are clearly stated",
    category: "compliance",
    required: true,
    helpText: "Verify required certifications are listed",
  },
  {
    id: "documentation_complete",
    text: "Documentation meets audit requirements",
    category: "documentation",
    required: true,
    helpText: "Confirm all required sections are present and complete",
  },
  {
    id: "previous_reviews_addressed",
    text: "Previous review feedback has been addressed",
    category: "quality",
    required: true,
    helpText: "Verify any issues from safety/SME reviews are resolved",
  },
  {
    id: "ready_for_publication",
    text: "SOP is ready for publication and field use",
    category: "quality",
    required: true,
    helpText: "Final confirmation that SOP meets all standards",
  },
];

// ==========================================================================
// WORKFLOW DEFINITIONS
// ==========================================================================

export const WORKFLOWS: Record<string, WorkflowDefinition> = {
  /**
   * Safety-Critical Workflow
   * Requires: Safety Specialist → Technical SME → EHS Manager
   * Used for HIGH risk SOPs
   */
  safety_critical: {
    id: "safety_critical",
    name: "Safety-Critical Review",
    description:
      "Full review workflow for high-risk, safety-critical procedures requiring Safety, SME, and EHS approval",
    applicableRiskTiers: ["HIGH"],
    stages: [
      {
        id: "safety_review",
        name: "Safety Review",
        description: "Initial safety assessment by Safety Specialist",
        requiredRole: "safety_specialist",
        checklist: SAFETY_CHECKLIST,
        slaHours: 48,
      },
      {
        id: "sme_review",
        name: "SME Review",
        description: "Technical validation by Subject Matter Expert",
        requiredRole: "sme",
        checklist: SME_CHECKLIST,
        slaHours: 48,
      },
      {
        id: "ehs_review",
        name: "EHS Review",
        description: "Final compliance approval by EHS Manager",
        requiredRole: "ehs_manager",
        checklist: EHS_CHECKLIST,
        slaHours: 24,
      },
    ],
    transitions: [
      { from: "draft", to: "safety_review", trigger: "auto" },
      { from: "safety_review", to: "sme_review", trigger: "approve" },
      { from: "sme_review", to: "ehs_review", trigger: "approve" },
      { from: "ehs_review", to: "approved", trigger: "approve" },
      { from: "*", to: "draft", trigger: "revision" },
      { from: "*", to: "archived", trigger: "reject" },
    ],
  },

  /**
   * Standard Workflow
   * Requires: Technical SME only
   * Used for MEDIUM risk SOPs
   */
  standard: {
    id: "standard",
    name: "Standard Review",
    description: "Standard review workflow requiring SME approval only",
    applicableRiskTiers: ["MEDIUM"],
    stages: [
      {
        id: "sme_review",
        name: "SME Review",
        description: "Technical validation by Subject Matter Expert",
        requiredRole: "sme",
        checklist: SME_CHECKLIST,
        slaHours: 72,
      },
    ],
    transitions: [
      { from: "draft", to: "sme_review", trigger: "auto" },
      { from: "sme_review", to: "approved", trigger: "approve" },
      { from: "*", to: "draft", trigger: "revision" },
      { from: "*", to: "archived", trigger: "reject" },
    ],
  },

  /**
   * Expedited Workflow
   * No mandatory review stages
   * Used for LOW risk SOPs (can be auto-approved based on config)
   */
  expedited: {
    id: "expedited",
    name: "Expedited (Low Risk)",
    description: "Expedited workflow for low-risk procedures with optional review",
    applicableRiskTiers: ["LOW"],
    stages: [], // No mandatory stages
    transitions: [
      {
        from: "draft",
        to: "approved",
        trigger: "auto",
        guard: (ctx) => ctx.riskTier === "LOW" && !ctx.isSafetyCritical,
      },
      { from: "*", to: "draft", trigger: "revision" },
    ],
  },
};

// ==========================================================================
// HELPER FUNCTIONS
// ==========================================================================

/**
 * Get workflow definition for a given risk tier
 */
export function getWorkflowForRiskTier(riskTier: string): WorkflowDefinition {
  switch (riskTier) {
    case "HIGH":
      return WORKFLOWS.safety_critical;
    case "MEDIUM":
      return WORKFLOWS.standard;
    case "LOW":
      return WORKFLOWS.expedited;
    default:
      // Default to standard workflow for unknown tiers
      return WORKFLOWS.standard;
  }
}

/**
 * Get the next stage in a workflow
 */
export function getNextStage(
  workflow: WorkflowDefinition,
  currentStage: string
): WorkflowDefinition["stages"][0] | null {
  const currentIndex = workflow.stages.findIndex((s) => s.id === currentStage);
  if (currentIndex === -1 || currentIndex >= workflow.stages.length - 1) {
    return null;
  }
  return workflow.stages[currentIndex + 1];
}

/**
 * Check if all required checklist items are passed
 */
export function checklistComplete(
  checklist: ChecklistItem[],
  responses: Array<{ id: string; passed: boolean }>
): { complete: boolean; missingRequired: string[] } {
  const responseMap = new Map(responses.map((r) => [r.id, r.passed]));
  const missingRequired: string[] = [];

  for (const item of checklist) {
    if (item.required && !responseMap.get(item.id)) {
      missingRequired.push(item.id);
    }
  }

  return {
    complete: missingRequired.length === 0,
    missingRequired,
  };
}

/**
 * Get all required roles for a workflow
 */
export function getRequiredRoles(workflow: WorkflowDefinition): string[] {
  return [...new Set(workflow.stages.map((s) => s.requiredRole))];
}
