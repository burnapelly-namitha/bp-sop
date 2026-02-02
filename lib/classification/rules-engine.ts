// ============================================================================
// SAFETY CLASSIFICATION RULES ENGINE
// Deterministic rules for classifying SOP risk tiers
// ============================================================================

import type { RiskTier, WorkflowTemplate } from "../types/sop";

// ==========================================================================
// TYPES
// ==========================================================================

export interface ClassificationInput {
  asset: {
    equipmentClass: string;
    hazardClasses: string[];
    criticalityTier: string;
  };
  task: {
    name: string;
    category: string;
    safetyTags: string[];
    isSafetyCritical: boolean;
  };
  site: {
    jurisdictions: string[];
    climateZone: string;
  };
}

export interface ClassificationRule {
  /** Unique rule ID */
  id: string;
  /** Rule name for display */
  name: string;
  /** Rule description */
  description: string;
  /** Condition function */
  condition: (input: ClassificationInput) => boolean;
  /** Result if condition is true */
  resultIfTrue: {
    riskTier?: RiskTier;
    tags?: string[];
    rationale: string;
  };
  /** Priority (lower = higher priority) */
  priority: number;
}

export interface ClassificationResult {
  /** Determined risk tier */
  riskTier: RiskTier;
  /** Workflow template to use */
  workflowTemplate: WorkflowTemplate;
  /** Accumulated tags */
  tags: string[];
  /** Combined rationale from matched rules */
  rationale: string;
  /** Confidence (1.0 for rule-based) */
  confidence: number;
  /** IDs of matched rules */
  matchedRuleIds: string[];
}

// ==========================================================================
// CONSTANTS
// ==========================================================================

/** Equipment classes that are always HIGH risk */
const HIGH_RISK_EQUIPMENT_CLASSES = [
  "fuel_dispenser",
  "electrical_panel",
  "generator",
  "compressor",
];

/** Hazard classes that trigger HIGH risk */
const HIGH_RISK_HAZARD_CLASSES = [
  "flammable",
  "high_voltage",
  "confined_space",
  "pressurized",
];

/** Safety tags that trigger HIGH risk */
const HIGH_RISK_SAFETY_TAGS = [
  "lockout_tagout",
  "confined_space",
  "hot_work",
  "arc_flash",
];

/** States with critical OSHA requirements */
const CRITICAL_OSHA_STATES = ["CA", "OR", "WA", "MI", "MN"];

/** Hazard classes that trigger critical OSHA review */
const OSHA_CRITICAL_HAZARDS = ["flammable", "confined_space", "chemical"];

// ==========================================================================
// CLASSIFICATION RULES
// ==========================================================================

export const CLASSIFICATION_RULES: ClassificationRule[] = [
  // ========== HIGH RISK EQUIPMENT RULES (Priority 1) ==========
  {
    id: "fuel_dispenser",
    name: "Fuel Dispenser Equipment",
    description: "Fuel dispensers handle flammable liquids",
    condition: (input) => input.asset.equipmentClass === "fuel_dispenser",
    resultIfTrue: {
      riskTier: "HIGH",
      tags: ["flammable", "fuel_system"],
      rationale: "Fuel dispensers handle flammable liquids requiring maximum safety controls",
    },
    priority: 1,
  },
  {
    id: "electrical_high_voltage",
    name: "High Voltage Electrical",
    description: "Equipment with high voltage electrical hazards",
    condition: (input) =>
      input.asset.hazardClasses.includes("high_voltage") ||
      input.asset.hazardClasses.includes("electrical"),
    resultIfTrue: {
      riskTier: "HIGH",
      tags: ["electrical", "arc_flash"],
      rationale: "High voltage electrical hazard requires specialized safety protocols",
    },
    priority: 1,
  },
  {
    id: "confined_space_equipment",
    name: "Confined Space Entry",
    description: "Equipment requiring confined space entry",
    condition: (input) => input.asset.hazardClasses.includes("confined_space"),
    resultIfTrue: {
      riskTier: "HIGH",
      tags: ["confined_space", "atmospheric_monitoring"],
      rationale: "Confined space entry is a permit-required high-risk activity",
    },
    priority: 1,
  },
  {
    id: "pressurized_systems",
    name: "Pressurized Systems",
    description: "Equipment with pressurized components",
    condition: (input) => input.asset.hazardClasses.includes("pressurized"),
    resultIfTrue: {
      riskTier: "HIGH",
      tags: ["pressurized", "energy_isolation"],
      rationale: "Pressurized systems require careful energy isolation procedures",
    },
    priority: 1,
  },

  // ========== HIGH RISK TASK RULES (Priority 2) ==========
  {
    id: "lockout_tagout_required",
    name: "LOTO Required",
    description: "Task requires lockout/tagout procedures",
    condition: (input) => input.task.safetyTags.includes("lockout_tagout"),
    resultIfTrue: {
      riskTier: "HIGH",
      tags: ["loto", "energy_isolation"],
      rationale: "Lockout/tagout procedure required for energy isolation",
    },
    priority: 2,
  },
  {
    id: "hot_work_required",
    name: "Hot Work Required",
    description: "Task involves hot work (welding, cutting, etc.)",
    condition: (input) => input.task.safetyTags.includes("hot_work"),
    resultIfTrue: {
      riskTier: "HIGH",
      tags: ["hot_work", "fire_watch"],
      rationale: "Hot work permit required with fire watch protocols",
    },
    priority: 2,
  },
  {
    id: "confined_space_entry",
    name: "Confined Space Entry Task",
    description: "Task requires confined space entry",
    condition: (input) => input.task.safetyTags.includes("confined_space"),
    resultIfTrue: {
      riskTier: "HIGH",
      tags: ["confined_space", "permit_required"],
      rationale: "Confined space entry permit and rescue plan required",
    },
    priority: 2,
  },
  {
    id: "fall_protection_required",
    name: "Fall Protection Required",
    description: "Task requires work at heights with fall protection",
    condition: (input) => input.task.safetyTags.includes("fall_protection"),
    resultIfTrue: {
      riskTier: "HIGH",
      tags: ["fall_protection", "work_at_heights"],
      rationale: "Work at heights requires fall protection systems",
    },
    priority: 2,
  },
  {
    id: "task_marked_safety_critical",
    name: "Task Marked Safety-Critical",
    description: "Task explicitly marked as safety-critical",
    condition: (input) => input.task.isSafetyCritical,
    resultIfTrue: {
      riskTier: "HIGH",
      rationale: "Task explicitly designated as safety-critical",
    },
    priority: 2,
  },

  // ========== REGULATORY TRIGGERS (Priority 3) ==========
  {
    id: "osha_critical_state",
    name: "OSHA Critical State Regulation",
    description: "State with stringent OSHA requirements",
    condition: (input) =>
      input.site.jurisdictions.some((j) => CRITICAL_OSHA_STATES.includes(j)) &&
      input.asset.hazardClasses.some((h) => OSHA_CRITICAL_HAZARDS.includes(h)),
    resultIfTrue: {
      riskTier: "HIGH",
      tags: ["regulatory_critical"],
      rationale: "State OSHA plan requires enhanced safety controls for this hazard class",
    },
    priority: 3,
  },

  // ========== MEDIUM RISK RULES (Priority 10) ==========
  {
    id: "critical_asset",
    name: "Critical Asset",
    description: "Asset marked as critical but no HIGH risk indicators",
    condition: (input) => input.asset.criticalityTier === "critical",
    resultIfTrue: {
      riskTier: "MEDIUM",
      rationale: "Critical asset requiring enhanced review but no HIGH risk indicators",
    },
    priority: 10,
  },
  {
    id: "repair_task",
    name: "Repair Task",
    description: "Repair tasks require additional review",
    condition: (input) => input.task.category === "repair",
    resultIfTrue: {
      riskTier: "MEDIUM",
      rationale: "Repair tasks may encounter unexpected conditions",
    },
    priority: 10,
  },
  {
    id: "essential_asset",
    name: "Essential Asset",
    description: "Essential asset requiring standard review",
    condition: (input) => input.asset.criticalityTier === "essential",
    resultIfTrue: {
      riskTier: "MEDIUM",
      rationale: "Essential asset with standard risk profile",
    },
    priority: 10,
  },

  // ========== LOW RISK DEFAULTS (Priority 100) ==========
  {
    id: "inspection_task",
    name: "Inspection Task",
    description: "Standard inspection tasks are typically low risk",
    condition: (input) =>
      input.task.category === "inspection" && input.task.safetyTags.length === 0,
    resultIfTrue: {
      riskTier: "LOW",
      rationale: "Standard inspection task with no specific hazards",
    },
    priority: 100,
  },
  {
    id: "default_low",
    name: "Default Low Risk",
    description: "Default classification when no other rules match",
    condition: () => true,
    resultIfTrue: {
      riskTier: "LOW",
      rationale: "No specific high-risk indicators identified",
    },
    priority: 999,
  },
];

// ==========================================================================
// CLASSIFICATION ENGINE
// ==========================================================================

/**
 * Classify the safety risk of an SOP based on asset, task, and site context
 */
export function classifySafetyRisk(input: ClassificationInput): ClassificationResult {
  // Find all matching rules
  const matchedRules = CLASSIFICATION_RULES.filter((rule) => rule.condition(input)).sort(
    (a, b) => a.priority - b.priority
  );

  if (matchedRules.length === 0) {
    // Should never happen due to default rule, but handle gracefully
    return {
      riskTier: "MEDIUM",
      workflowTemplate: "standard",
      tags: [],
      rationale: "No classification rules matched - defaulting to MEDIUM risk",
      confidence: 0.5,
      matchedRuleIds: [],
    };
  }

  // Primary rule determines risk tier
  const primaryRule = matchedRules[0];

  // Collect all tags from matched rules
  const allTags = matchedRules.flatMap((r) => r.resultIfTrue.tags || []);
  const uniqueTags = [...new Set(allTags)];

  // Determine risk tier (highest priority rule with a tier wins)
  let riskTier: RiskTier = "LOW";
  for (const rule of matchedRules) {
    if (rule.resultIfTrue.riskTier) {
      riskTier = rule.resultIfTrue.riskTier;
      break;
    }
  }

  // Map risk tier to workflow template
  const workflowTemplate: WorkflowTemplate =
    riskTier === "HIGH"
      ? "safety_critical"
      : riskTier === "MEDIUM"
        ? "standard"
        : "expedited";

  // Combine rationales from high-priority matched rules
  const rationales = matchedRules
    .slice(0, 3) // Top 3 rules
    .map((r) => r.resultIfTrue.rationale);

  return {
    riskTier,
    workflowTemplate,
    tags: uniqueTags,
    rationale: rationales.join("; "),
    confidence: 1.0, // Rule-based = deterministic
    matchedRuleIds: matchedRules.map((r) => r.id),
  };
}

/**
 * Get a human-readable explanation of the classification
 */
export function explainClassification(result: ClassificationResult): string {
  const riskLevel =
    result.riskTier === "HIGH"
      ? "high risk"
      : result.riskTier === "MEDIUM"
        ? "medium risk"
        : "low risk";

  const workflowDesc =
    result.workflowTemplate === "safety_critical"
      ? "requires Safety Specialist, SME, and EHS Manager approval"
      : result.workflowTemplate === "standard"
        ? "requires SME approval"
        : "can be expedited with minimal review";

  return `This SOP is classified as ${riskLevel.toUpperCase()} and ${workflowDesc}.\n\nRationale: ${result.rationale}`;
}

/**
 * Check if a classification requires human validation
 */
export function requiresHumanValidation(result: ClassificationResult): boolean {
  // Always route to human if:
  // 1. Multiple HIGH risk rules matched (complex situation)
  // 2. Confidence is somehow low (shouldn't happen with rules)
  // 3. Conflicting signals (tags suggest different risk levels)

  const highRiskRuleCount = result.matchedRuleIds.filter((id) => {
    const rule = CLASSIFICATION_RULES.find((r) => r.id === id);
    return rule && rule.resultIfTrue.riskTier === "HIGH";
  }).length;

  return highRiskRuleCount > 2 || result.confidence < 0.8;
}
