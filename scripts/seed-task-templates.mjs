import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

// Use production Convex URL or override with env var
const CONVEX_URL =
  process.env.CONVEX_URL || "https://gregarious-kudu-30.convex.cloud";

const client = new ConvexHttpClient(CONVEX_URL);

const taskTemplates = [
  // Fuel Dispenser Tasks
  {
    equipmentClass: "fuel_dispenser",
    name: "Daily Visual Inspection",
    description:
      "Perform visual inspection of dispenser for leaks, damage, and proper operation",
    category: "inspection",
    defaultInterval: "daily",
    safetyTags: [],
    estimatedDuration: 15,
    requiredCertifications: [],
    isSafetyCritical: false,
  },
  {
    equipmentClass: "fuel_dispenser",
    name: "Monthly Filter Replacement",
    description: "Replace fuel filters and inspect internal components",
    category: "maintenance",
    defaultInterval: "monthly",
    safetyTags: ["lockout_tagout"],
    estimatedDuration: 45,
    requiredCertifications: ["fuel_systems"],
    isSafetyCritical: true,
  },
  {
    equipmentClass: "fuel_dispenser",
    name: "Fuel Leak Emergency Response",
    description: "Emergency procedure for fuel leak detection and containment",
    category: "emergency",
    safetyTags: ["lockout_tagout", "chemical_handling"],
    estimatedDuration: 30,
    requiredCertifications: ["hazmat", "fuel_systems"],
    isSafetyCritical: true,
  },
  // ATG System Tasks
  {
    equipmentClass: "atg_system",
    name: "Daily ATG System Check",
    description:
      "Verify ATG readings, check for alarms, and confirm communication",
    category: "inspection",
    defaultInterval: "daily",
    safetyTags: [],
    estimatedDuration: 10,
    requiredCertifications: [],
    isSafetyCritical: false,
  },
  {
    equipmentClass: "atg_system",
    name: "Monthly Probe Calibration Verification",
    description:
      "Verify probe calibration and accuracy against manual measurements",
    category: "inspection",
    defaultInterval: "monthly",
    safetyTags: [],
    estimatedDuration: 45,
    requiredCertifications: ["atg_certified"],
    isSafetyCritical: true,
  },
  {
    equipmentClass: "atg_system",
    name: "Annual ATG System Certification",
    description: "Complete system certification per regulatory requirements",
    category: "inspection",
    defaultInterval: "annually",
    safetyTags: [],
    estimatedDuration: 180,
    requiredCertifications: ["atg_certified", "regulatory_compliance"],
    isSafetyCritical: true,
  },
  // Electrical Panel Tasks
  {
    equipmentClass: "electrical_panel",
    name: "Quarterly Thermal Inspection",
    description:
      "Perform thermal imaging inspection of electrical connections",
    category: "inspection",
    defaultInterval: "quarterly",
    safetyTags: ["arc_flash"],
    estimatedDuration: 60,
    requiredCertifications: ["electrical", "thermography"],
    isSafetyCritical: true,
  },
  {
    equipmentClass: "electrical_panel",
    name: "Annual Preventive Maintenance",
    description:
      "Comprehensive inspection and maintenance of electrical panel",
    category: "maintenance",
    defaultInterval: "annually",
    safetyTags: ["lockout_tagout", "arc_flash"],
    estimatedDuration: 240,
    requiredCertifications: ["electrical", "nfpa_70e"],
    isSafetyCritical: true,
  },
  // Tank Tasks
  {
    equipmentClass: "tank",
    name: "Monthly Tank Gauge Inspection",
    description: "Verify tank gauge readings and check for discrepancies",
    category: "inspection",
    defaultInterval: "monthly",
    safetyTags: [],
    estimatedDuration: 30,
    requiredCertifications: ["fuel_systems"],
    isSafetyCritical: false,
  },
  {
    equipmentClass: "tank",
    name: "Annual Tank Integrity Test",
    description:
      "Perform comprehensive tank integrity and leak detection test",
    category: "inspection",
    defaultInterval: "annually",
    safetyTags: ["confined_space"],
    estimatedDuration: 480,
    requiredCertifications: ["tank_testing", "confined_space"],
    isSafetyCritical: true,
  },
  // Pump Tasks
  {
    equipmentClass: "pump",
    name: "Weekly Pump Inspection",
    description: "Check pump operation, flow rates, and vibration levels",
    category: "inspection",
    defaultInterval: "weekly",
    safetyTags: [],
    estimatedDuration: 20,
    requiredCertifications: [],
    isSafetyCritical: false,
  },
  {
    equipmentClass: "pump",
    name: "Pump Seal Replacement",
    description: "Replace pump seals and gaskets",
    category: "repair",
    safetyTags: ["lockout_tagout"],
    estimatedDuration: 120,
    requiredCertifications: ["pump_systems"],
    isSafetyCritical: true,
  },
  // Generator Tasks
  {
    equipmentClass: "generator",
    name: "Weekly Generator Test Run",
    description:
      "Start generator and run under load for operational verification",
    category: "inspection",
    defaultInterval: "weekly",
    safetyTags: [],
    estimatedDuration: 30,
    requiredCertifications: ["generator_ops"],
    isSafetyCritical: false,
  },
  {
    equipmentClass: "generator",
    name: "Generator Oil and Filter Change",
    description: "Replace engine oil and filters per OEM schedule",
    category: "maintenance",
    defaultInterval: "quarterly",
    safetyTags: ["hot_work"],
    estimatedDuration: 90,
    requiredCertifications: ["generator_ops"],
    isSafetyCritical: true,
  },
  // Vapor Recovery Tasks
  {
    equipmentClass: "vapor_recovery",
    name: "Monthly Vapor Recovery System Check",
    description:
      "Inspect vapor recovery system components and verify proper operation",
    category: "inspection",
    defaultInterval: "monthly",
    safetyTags: ["chemical_handling"],
    estimatedDuration: 45,
    requiredCertifications: ["vapor_recovery"],
    isSafetyCritical: true,
  },
  {
    equipmentClass: "vapor_recovery",
    name: "Quarterly Vapor Recovery Efficiency Test",
    description: "Test system efficiency and compliance with regulations",
    category: "inspection",
    defaultInterval: "quarterly",
    safetyTags: ["chemical_handling"],
    estimatedDuration: 90,
    requiredCertifications: ["vapor_recovery", "regulatory_compliance"],
    isSafetyCritical: true,
  },
  // POS System Tasks
  {
    equipmentClass: "pos_system",
    name: "Daily POS System Verification",
    description:
      "Verify POS connectivity, transaction processing, and receipt printing",
    category: "inspection",
    defaultInterval: "daily",
    safetyTags: [],
    estimatedDuration: 10,
    requiredCertifications: [],
    isSafetyCritical: false,
  },
  {
    equipmentClass: "pos_system",
    name: "Monthly POS Security Update",
    description: "Apply security patches and verify PCI compliance",
    category: "maintenance",
    defaultInterval: "monthly",
    safetyTags: [],
    estimatedDuration: 30,
    requiredCertifications: ["it_systems"],
    isSafetyCritical: false,
  },
  // Tank Monitor Tasks
  {
    equipmentClass: "tank_monitor",
    name: "Weekly Tank Monitor Calibration Check",
    description: "Verify sensor accuracy and alarm thresholds",
    category: "inspection",
    defaultInterval: "weekly",
    safetyTags: [],
    estimatedDuration: 20,
    requiredCertifications: ["atg_certified"],
    isSafetyCritical: false,
  },
  {
    equipmentClass: "tank_monitor",
    name: "Annual Tank Monitor Certification",
    description:
      "Complete certification and regulatory compliance verification",
    category: "inspection",
    defaultInterval: "annually",
    safetyTags: [],
    estimatedDuration: 120,
    requiredCertifications: ["atg_certified", "regulatory_compliance"],
    isSafetyCritical: true,
  },
  // Lighting Tasks
  {
    equipmentClass: "lighting",
    name: "Monthly Canopy Lighting Inspection",
    description: "Inspect all lighting fixtures, replace burned bulbs",
    category: "inspection",
    defaultInterval: "monthly",
    safetyTags: ["fall_protection"],
    estimatedDuration: 60,
    requiredCertifications: [],
    isSafetyCritical: false,
  },
  {
    equipmentClass: "lighting",
    name: "Annual Lighting System Maintenance",
    description: "Clean fixtures, check wiring, verify photocell operation",
    category: "maintenance",
    defaultInterval: "annually",
    safetyTags: ["fall_protection", "electrical"],
    estimatedDuration: 180,
    requiredCertifications: ["electrical"],
    isSafetyCritical: false,
  },
  // HVAC Tasks
  {
    equipmentClass: "hvac",
    name: "Monthly HVAC Filter Replacement",
    description: "Replace air filters and inspect system operation",
    category: "maintenance",
    defaultInterval: "monthly",
    safetyTags: [],
    estimatedDuration: 30,
    requiredCertifications: [],
    isSafetyCritical: false,
  },
  {
    equipmentClass: "hvac",
    name: "Quarterly HVAC Preventive Maintenance",
    description:
      "Comprehensive system check, coil cleaning, refrigerant verification",
    category: "maintenance",
    defaultInterval: "quarterly",
    safetyTags: ["chemical_handling"],
    estimatedDuration: 120,
    requiredCertifications: ["hvac_certified"],
    isSafetyCritical: false,
  },
  // Fire Suppression Tasks
  {
    equipmentClass: "fire_suppression",
    name: "Monthly Fire Suppression Inspection",
    description: "Visual inspection of fire suppression system components",
    category: "inspection",
    defaultInterval: "monthly",
    safetyTags: [],
    estimatedDuration: 30,
    requiredCertifications: ["fire_safety"],
    isSafetyCritical: true,
  },
  {
    equipmentClass: "fire_suppression",
    name: "Annual Fire Suppression System Test",
    description:
      "Complete system test and certification per NFPA requirements",
    category: "inspection",
    defaultInterval: "annually",
    safetyTags: ["chemical_handling"],
    estimatedDuration: 240,
    requiredCertifications: ["fire_safety", "nfpa_certified"],
    isSafetyCritical: true,
  },
];

async function seedTaskTemplates() {
  console.log("📋 Seeding task templates...\n");
  console.log(`📡 Using Convex URL: ${CONVEX_URL}\n`);

  let inserted = 0;
  let skipped = 0;

  for (const template of taskTemplates) {
    try {
      await client.mutation(api.taskTemplates.create, template);
      inserted++;
      console.log(`   ✓ ${template.equipmentClass}: ${template.name}`);
    } catch (e) {
      if (e.message?.includes("already exists")) {
        skipped++;
      } else {
        console.error(`   ❌ Failed: ${template.name}:`, e.message);
      }
    }
  }

  console.log(`\n✅ Task template seeding complete!`);
  console.log(`   Inserted: ${inserted}`);
  console.log(`   Skipped: ${skipped}`);
}

seedTaskTemplates().catch(console.error);
