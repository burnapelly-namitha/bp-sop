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
 * Add coordinates to existing sites that are missing them
 * Uses approximate coordinates based on country/state
 */
export const addCoordinatesToSites = mutation({
  handler: async (ctx) => {
    // Coordinate mappings for US states and countries
    const usStateCoordinates: Record<string, { lat: number; lng: number }> = {
      AL: { lat: 32.377716, lng: -86.300568 },
      AK: { lat: 58.301935, lng: -134.419740 },
      AZ: { lat: 33.448376, lng: -112.074036 },
      AR: { lat: 34.746613, lng: -92.288986 },
      CA: { lat: 34.052235, lng: -118.243683 },
      CO: { lat: 39.739236, lng: -104.990251 },
      CT: { lat: 41.763710, lng: -72.685093 },
      DE: { lat: 39.739071, lng: -75.539787 },
      FL: { lat: 27.994402, lng: -81.760254 },
      GA: { lat: 33.749027, lng: -84.388229 },
      HI: { lat: 21.306944, lng: -157.858337 },
      ID: { lat: 43.617775, lng: -116.199722 },
      IL: { lat: 41.878113, lng: -87.629799 },
      IN: { lat: 39.791000, lng: -86.148003 },
      IA: { lat: 41.591087, lng: -93.603729 },
      KS: { lat: 39.048191, lng: -95.677956 },
      KY: { lat: 38.186722, lng: -84.875374 },
      LA: { lat: 30.457069, lng: -91.187393 },
      ME: { lat: 44.307167, lng: -69.781693 },
      MD: { lat: 39.045753, lng: -76.641273 },
      MA: { lat: 42.358894, lng: -71.056742 },
      MI: { lat: 42.733635, lng: -84.555328 },
      MN: { lat: 44.955097, lng: -93.102211 },
      MS: { lat: 32.298690, lng: -90.184776 },
      MO: { lat: 38.579201, lng: -92.172935 },
      MT: { lat: 46.585709, lng: -112.018417 },
      NE: { lat: 40.808075, lng: -96.699654 },
      NV: { lat: 36.114647, lng: -115.172813 },
      NH: { lat: 43.206898, lng: -71.537994 },
      NJ: { lat: 40.058323, lng: -74.405663 },
      NM: { lat: 35.682240, lng: -105.939728 },
      NY: { lat: 40.712776, lng: -74.005974 },
      NC: { lat: 35.787743, lng: -78.644257 },
      ND: { lat: 46.825905, lng: -100.778275 },
      OH: { lat: 39.983334, lng: -82.983330 },
      OK: { lat: 35.492207, lng: -97.503342 },
      OR: { lat: 44.942898, lng: -123.035096 },
      PA: { lat: 40.273191, lng: -76.886701 },
      RI: { lat: 41.830914, lng: -71.414963 },
      SC: { lat: 34.000343, lng: -81.033211 },
      SD: { lat: 44.367031, lng: -100.346405 },
      TN: { lat: 35.517491, lng: -86.580447 },
      TX: { lat: 29.760427, lng: -95.369804 },
      UT: { lat: 40.758701, lng: -111.876183 },
      VT: { lat: 44.262436, lng: -72.580536 },
      VA: { lat: 37.540725, lng: -77.436048 },
      WA: { lat: 47.606209, lng: -122.332069 },
      WV: { lat: 38.336246, lng: -81.612328 },
      WI: { lat: 43.038902, lng: -87.906471 },
      WY: { lat: 41.140259, lng: -104.820236 },
    };

    const countryCoordinates: Record<string, { lat: number; lng: number }> = {
      USA: { lat: 37.0902, lng: -95.7129 },
      Canada: { lat: 56.1304, lng: -106.3468 },
      Mexico: { lat: 23.6345, lng: -102.5528 },
      Brazil: { lat: -14.2350, lng: -51.9253 },
      UK: { lat: 51.5074, lng: -0.1278 },
      Germany: { lat: 51.1657, lng: 10.4515 },
      France: { lat: 46.2276, lng: 2.2137 },
      Japan: { lat: 36.2048, lng: 138.2529 },
      China: { lat: 35.8617, lng: 104.1954 },
      Australia: { lat: -25.2744, lng: 133.7751 },
      India: { lat: 20.5937, lng: 78.9629 },
      UAE: { lat: 23.4241, lng: 53.8478 },
      "Saudi Arabia": { lat: 23.8859, lng: 45.0792 },
    };

    const sites = await ctx.db.query("sites").collect();
    let updated = 0;

    for (const site of sites) {
      // Skip sites that already have coordinates
      if (site.location.coordinates) {
        continue;
      }

      let coords: { lat: number; lng: number } | null = null;

      // Try to get coordinates from state (for USA)
      if (site.location.country === "USA" && site.location.state) {
        coords = usStateCoordinates[site.location.state];
      }

      // Fall back to country coordinates
      if (!coords && site.location.country) {
        coords = countryCoordinates[site.location.country];
      }

      // Default to random US location if nothing found
      if (!coords) {
        coords = {
          lat: 30 + Math.random() * 15,
          lng: -120 + Math.random() * 50,
        };
      }

      // Add some randomness to avoid overlapping markers
      const jitter = 2; // degrees
      coords = {
        lat: coords.lat + (Math.random() - 0.5) * jitter,
        lng: coords.lng + (Math.random() - 0.5) * jitter,
      };

      await ctx.db.patch(site._id, {
        location: {
          ...site.location,
          coordinates: coords,
        },
        updatedAt: Date.now(),
      });
      updated++;
    }

    return {
      message: `Added coordinates to ${updated} sites`,
      updated,
      total: sites.length,
    };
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
