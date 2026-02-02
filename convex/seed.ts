import { mutation } from "./_generated/server";

/**
 * Seed the database with sample data for development
 */
export const seedDatabase = mutation({
  handler: async (ctx) => {
    const now = Date.now();

    // Check if already seeded
    const existingSites = await ctx.db.query("sites").first();
    if (existingSites) {
      return { message: "Database already seeded", seeded: false };
    }

    // ==========================================================================
    // SITES
    // ==========================================================================
    const sites = [
      {
        name: "Atlanta Main Station",
        code: "ATL-001",
        location: {
          address: "1234 Fuel Station Way",
          city: "Atlanta",
          state: "GA",
          country: "USA",
          coordinates: { lat: 33.749, lng: -84.388 },
        },
        climateZone: "humid_subtropical",
        operationalProfile: {
          throughputTier: "high",
          operatingHours: "24/7",
          peakSeasons: ["summer", "holiday"],
        },
        jurisdictions: ["GA", "FEDERAL"],
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Houston Distribution Center",
        code: "HOU-001",
        location: {
          address: "5678 Energy Blvd",
          city: "Houston",
          state: "TX",
          country: "USA",
          coordinates: { lat: 29.76, lng: -95.37 },
        },
        climateZone: "humid_subtropical",
        operationalProfile: {
          throughputTier: "high",
          operatingHours: "24/7",
          peakSeasons: ["summer"],
        },
        jurisdictions: ["TX", "FEDERAL"],
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Los Angeles Terminal",
        code: "LAX-001",
        location: {
          address: "9012 Harbor Gateway",
          city: "Los Angeles",
          state: "CA",
          country: "USA",
          coordinates: { lat: 34.052, lng: -118.244 },
        },
        climateZone: "mediterranean",
        operationalProfile: {
          throughputTier: "medium",
          operatingHours: "extended",
          peakSeasons: ["summer", "winter"],
        },
        jurisdictions: ["CA", "FEDERAL"],
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Denver Regional Hub",
        code: "DEN-001",
        location: {
          address: "2500 Energy Parkway",
          city: "Denver",
          state: "CO",
          country: "USA",
          coordinates: { lat: 39.7392, lng: -104.9903 },
        },
        climateZone: "continental",
        operationalProfile: {
          throughputTier: "medium",
          operatingHours: "extended",
          peakSeasons: ["summer", "winter"],
        },
        jurisdictions: ["CO", "FEDERAL"],
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Seattle Pacific Terminal",
        code: "SEA-001",
        location: {
          address: "1800 Maritime Way",
          city: "Seattle",
          state: "WA",
          country: "USA",
          coordinates: { lat: 47.6062, lng: -122.3321 },
        },
        climateZone: "temperate",
        operationalProfile: {
          throughputTier: "high",
          operatingHours: "24/7",
          peakSeasons: ["summer"],
        },
        jurisdictions: ["WA", "FEDERAL"],
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        name: "Miami South Station",
        code: "MIA-001",
        location: {
          address: "4200 Port Boulevard",
          city: "Miami",
          state: "FL",
          country: "USA",
          coordinates: { lat: 25.7617, lng: -80.1918 },
        },
        climateZone: "tropical",
        operationalProfile: {
          throughputTier: "medium",
          operatingHours: "extended",
          peakSeasons: ["winter", "spring"],
        },
        jurisdictions: ["FL", "FEDERAL"],
        status: "maintenance",
        createdAt: now,
        updatedAt: now,
      },
    ];

    const siteIds = [];
    for (const site of sites) {
      const id = await ctx.db.insert("sites", site);
      siteIds.push(id);
    }

    // ==========================================================================
    // ASSETS
    // ==========================================================================
    const assetsData = [
      // Atlanta assets
      {
        siteId: siteIds[0],
        name: "Fuel Dispenser Unit A1",
        assetTag: "ATL-FD-001",
        equipmentClass: "fuel_dispenser",
        manufacturer: "Gilbarco Veeder-Root",
        model: "Encore 700 S",
        serialNumber: "GVR-2024-001234",
        installDate: "2020-03-15",
        warrantyExpiry: "2025-03-15",
        hazardClasses: ["flammable", "electrical"],
        criticalityTier: "critical",
        operatingHours: 12500,
        maxOperatingHours: 20000,
        cycles: 35000,
        maxCycles: 50000,
        conditionIndicators: {
          vibrationLevel: 25,
          temperatureCelsius: 35,
          flowEfficiency: 95,
          motorCurrentDraw: 8,
          leakDetected: false,
        },
        status: "operational" as const,
      },
      {
        siteId: siteIds[0],
        name: "Main Electrical Panel",
        assetTag: "ATL-EP-001",
        equipmentClass: "electrical_panel",
        manufacturer: "Schneider Electric",
        model: "Square D NF",
        serialNumber: "SE-2019-005678",
        installDate: "2019-06-20",
        hazardClasses: ["electrical", "high_voltage"],
        criticalityTier: "critical",
        operatingHours: 45000,
        maxOperatingHours: 100000,
        cycles: 0,
        maxCycles: 0,
        conditionIndicators: {
          temperatureCelsius: 42,
        },
        status: "operational" as const,
      },
      // Houston assets
      {
        siteId: siteIds[1],
        name: "Underground Storage Tank 1",
        assetTag: "HOU-UST-001",
        equipmentClass: "tank",
        manufacturer: "Xerxes Corporation",
        model: "Double-Wall FRP",
        serialNumber: "XC-2018-009876",
        installDate: "2018-09-01",
        hazardClasses: ["flammable", "confined_space"],
        criticalityTier: "critical",
        operatingHours: 0,
        maxOperatingHours: 0,
        cycles: 0,
        maxCycles: 0,
        throughputLiters: 3500000,
        maxThroughputLiters: 5000000,
        conditionIndicators: {
          leakDetected: false,
        },
        status: "operational" as const,
      },
      {
        siteId: siteIds[1],
        name: "Fuel Transfer Pump",
        assetTag: "HOU-FP-001",
        equipmentClass: "pump",
        manufacturer: "Red Jacket",
        model: "Submersible Turbine",
        serialNumber: "RJ-2021-003456",
        installDate: "2021-01-15",
        hazardClasses: ["flammable", "electrical"],
        criticalityTier: "essential",
        operatingHours: 8500,
        maxOperatingHours: 15000,
        cycles: 25000,
        maxCycles: 40000,
        conditionIndicators: {
          vibrationLevel: 35,
          flowEfficiency: 92,
          motorCurrentDraw: 12,
        },
        status: "operational" as const,
      },
      // LA assets
      {
        siteId: siteIds[2],
        name: "Emergency Generator",
        assetTag: "LAX-GEN-001",
        equipmentClass: "generator",
        manufacturer: "Caterpillar",
        model: "C9.3 Marine",
        serialNumber: "CAT-2022-007890",
        installDate: "2022-05-10",
        hazardClasses: ["flammable", "rotating_equipment"],
        criticalityTier: "critical",
        operatingHours: 250,
        maxOperatingHours: 5000,
        cycles: 150,
        maxCycles: 2000,
        conditionIndicators: {
          vibrationLevel: 15,
          temperatureCelsius: 65,
        },
        status: "operational" as const,
      },
    ];

    const assetIds = [];
    for (const asset of assetsData) {
      const id = await ctx.db.insert("assets", {
        ...asset,
        createdAt: now,
        updatedAt: now,
      });
      assetIds.push(id);
    }

    // ==========================================================================
    // TASK TEMPLATES
    // ==========================================================================
    const taskTemplates = [
      // Fuel Dispenser Tasks
      {
        equipmentClass: "fuel_dispenser",
        name: "Daily Visual Inspection",
        description: "Perform visual inspection of dispenser for leaks, damage, and proper operation",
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
      // Electrical Panel Tasks
      {
        equipmentClass: "electrical_panel",
        name: "Quarterly Thermal Inspection",
        description: "Perform thermal imaging inspection of electrical connections",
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
        description: "Comprehensive inspection and maintenance of electrical panel",
        category: "maintenance",
        defaultInterval: "annually",
        safetyTags: ["lockout_tagout", "arc_flash"],
        estimatedDuration: 240,
        requiredCertifications: ["electrical", "nfpa_70e"],
        isSafetyCritical: true,
      },
      // Tank Tasks (legacy equipment class)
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
        description: "Perform comprehensive tank integrity and leak detection test",
        category: "inspection",
        defaultInterval: "annually",
        safetyTags: ["confined_space"],
        estimatedDuration: 480,
        requiredCertifications: ["tank_testing", "confined_space"],
        isSafetyCritical: true,
      },
      // Underground Storage Tank Tasks
      {
        equipmentClass: "underground_storage_tank",
        name: "Monthly UST Gauge Inspection",
        description: "Verify underground storage tank gauge readings and check for discrepancies",
        category: "inspection",
        defaultInterval: "monthly",
        safetyTags: [],
        estimatedDuration: 30,
        requiredCertifications: ["fuel_systems"],
        isSafetyCritical: false,
      },
      {
        equipmentClass: "underground_storage_tank",
        name: "Annual UST Integrity Test",
        description: "Perform comprehensive underground storage tank integrity and leak detection test per EPA regulations",
        category: "inspection",
        defaultInterval: "annually",
        safetyTags: ["confined_space"],
        estimatedDuration: 480,
        requiredCertifications: ["tank_testing", "confined_space"],
        isSafetyCritical: true,
      },
      {
        equipmentClass: "underground_storage_tank",
        name: "UST Leak Detection System Check",
        description: "Verify leak detection system functionality and sensor calibration",
        category: "inspection",
        defaultInterval: "monthly",
        safetyTags: [],
        estimatedDuration: 45,
        requiredCertifications: ["fuel_systems"],
        isSafetyCritical: true,
      },
      {
        equipmentClass: "underground_storage_tank",
        name: "UST Cathodic Protection Test",
        description: "Test cathodic protection system per EPA 40 CFR 280 requirements",
        category: "inspection",
        defaultInterval: "annually",
        safetyTags: ["electrical"],
        estimatedDuration: 120,
        requiredCertifications: ["corrosion_testing"],
        isSafetyCritical: true,
      },
      {
        equipmentClass: "underground_storage_tank",
        name: "UST Overfill Prevention Inspection",
        description: "Inspect overfill prevention equipment per EPA regulations",
        category: "inspection",
        defaultInterval: "annually",
        safetyTags: [],
        estimatedDuration: 60,
        requiredCertifications: ["fuel_systems"],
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
        description: "Start generator and run under load for operational verification",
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
    ];

    for (const template of taskTemplates) {
      await ctx.db.insert("taskTemplates", {
        ...template,
        createdAt: now,
        updatedAt: now,
      });
    }

    return {
      message: "Database seeded successfully",
      seeded: true,
      counts: {
        sites: siteIds.length,
        assets: assetIds.length,
        taskTemplates: taskTemplates.length,
      },
    };
  },
});

/**
 * Add underground storage tank task templates
 */
export const addUSTTaskTemplates = mutation({
  handler: async (ctx) => {
    const now = Date.now();

    // Check if UST templates already exist
    const existingUST = await ctx.db
      .query("taskTemplates")
      .filter((q) => q.eq(q.field("equipmentClass"), "underground_storage_tank"))
      .first();

    if (existingUST) {
      return { message: "UST task templates already exist", added: 0 };
    }

    const ustTemplates = [
      {
        equipmentClass: "underground_storage_tank",
        name: "Monthly UST Gauge Inspection",
        description: "Verify underground storage tank gauge readings and check for discrepancies",
        category: "inspection",
        defaultInterval: "monthly",
        safetyTags: [] as string[],
        estimatedDuration: 30,
        requiredCertifications: ["fuel_systems"],
        isSafetyCritical: false,
      },
      {
        equipmentClass: "underground_storage_tank",
        name: "Annual UST Integrity Test",
        description: "Perform comprehensive underground storage tank integrity and leak detection test per EPA regulations",
        category: "inspection",
        defaultInterval: "annually",
        safetyTags: ["confined_space"],
        estimatedDuration: 480,
        requiredCertifications: ["tank_testing", "confined_space"],
        isSafetyCritical: true,
      },
      {
        equipmentClass: "underground_storage_tank",
        name: "UST Leak Detection System Check",
        description: "Verify leak detection system functionality and sensor calibration",
        category: "inspection",
        defaultInterval: "monthly",
        safetyTags: [] as string[],
        estimatedDuration: 45,
        requiredCertifications: ["fuel_systems"],
        isSafetyCritical: true,
      },
      {
        equipmentClass: "underground_storage_tank",
        name: "UST Cathodic Protection Test",
        description: "Test cathodic protection system per EPA 40 CFR 280 requirements",
        category: "inspection",
        defaultInterval: "annually",
        safetyTags: ["electrical"],
        estimatedDuration: 120,
        requiredCertifications: ["corrosion_testing"],
        isSafetyCritical: true,
      },
      {
        equipmentClass: "underground_storage_tank",
        name: "UST Overfill Prevention Inspection",
        description: "Inspect overfill prevention equipment per EPA regulations",
        category: "inspection",
        defaultInterval: "annually",
        safetyTags: [] as string[],
        estimatedDuration: 60,
        requiredCertifications: ["fuel_systems"],
        isSafetyCritical: true,
      },
    ];

    for (const template of ustTemplates) {
      await ctx.db.insert("taskTemplates", {
        ...template,
        createdAt: now,
        updatedAt: now,
      });
    }

    return { message: "UST task templates added", added: ustTemplates.length };
  },
});

/**
 * Clear all data (for development only)
 */
export const clearDatabase = mutation({
  handler: async (ctx) => {
    // Delete in order to respect foreign key-like relationships
    const tables = [
      "aiDecisionLogs",
      "reviews",
      "sopOutputs",
      "sops",
      "generationJobs",
      "documentChunks",
      "documents",
      "taskTemplates",
      "assets",
      "sites",
      "auditTrail",
      "chatMessages",
      "chatConversations",
      "users",
    ];

    let totalDeleted = 0;

    for (const tableName of tables) {
      const items = await ctx.db.query(tableName as never).collect() as Array<{ _id: string }>;
      for (const item of items) {
        await ctx.db.delete(item._id as never);
        totalDeleted++;
      }
    }

    return { message: `Deleted ${totalDeleted} records`, success: true };
  },
});
