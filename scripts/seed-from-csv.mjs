import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Use production Convex URL or override with env var
const CONVEX_URL =
  process.env.CONVEX_URL || "https://gregarious-kudu-30.convex.cloud";

const client = new ConvexHttpClient(CONVEX_URL);

// Simple CSV parser
function parseCSV(content) {
  const lines = content.trim().split("\n");
  const headers = parseCSVLine(lines[0]);
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });
    rows.push(row);
  }

  return rows;
}

// Parse a single CSV line handling quoted fields
function parseCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());

  return result;
}

// Map climate zone from CSV to schema
function mapClimateZone(csvClimate) {
  const mapping = {
    "Polar/Cold": "polar",
    Continental: "continental",
    Temperate: "temperate",
    Arid: "arid",
    Tropical: "tropical",
    Mediterranean: "mediterranean",
  };
  return mapping[csvClimate] || csvClimate.toLowerCase().replace(/[^a-z]/g, "_");
}

// Map operating hours from CSV to schema
function mapOperatingHours(csvHours) {
  if (csvHours.includes("24/7")) return "24/7";
  if (csvHours.includes("18-20")) return "extended";
  if (csvHours.includes("Standard")) return "standard";
  return "standard";
}

// Map throughput to tier
function mapThroughputTier(gallons) {
  const num = parseInt(gallons) || 0;
  if (num > 70000) return "high";
  if (num > 40000) return "medium";
  return "low";
}

// Parse jurisdiction string
function parseJurisdictions(jurisdiction) {
  // e.g., "EPA + NY DEP (Strict)" -> ["EPA", "NY"]
  const parts = jurisdiction.split("+").map((p) => p.trim());
  const result = [];

  for (const part of parts) {
    if (part.includes("EPA")) {
      result.push("FEDERAL");
    }
    // Extract state code if present
    const stateMatch = part.match(/([A-Z]{2})\s/);
    if (stateMatch) {
      result.push(stateMatch[1]);
    }
  }

  return result.length > 0 ? result : ["FEDERAL"];
}

// Map equipment type to equipment class
function mapEquipmentClass(equipmentType) {
  const mapping = {
    "Fuel Dispenser": "fuel_dispenser",
    "ATG System": "atg_system",
    "Submersible Pump": "pump",
    "Emergency Generator": "generator",
    "Vapor Recovery": "vapor_recovery",
    "POS System": "pos_system",
    "Tank Monitor": "tank_monitor",
    "Canopy Lighting": "lighting",
    "HVAC System": "hvac",
    "Fire Suppression": "fire_suppression",
    "Electrical Panel": "electrical_panel",
    "UST System": "tank",
  };
  return mapping[equipmentType] || equipmentType.toLowerCase().replace(/\s+/g, "_");
}

// Map criticality
function mapCriticality(criticality) {
  const mapping = {
    High: "critical",
    Medium: "essential",
    Low: "standard",
    Critical: "critical",
  };
  return mapping[criticality] || "standard";
}

// Map condition to status
function mapConditionToStatus(condition) {
  const mapping = {
    Excellent: "operational",
    Good: "operational",
    Fair: "warning",
    Poor: "critical",
    "Needs Repair": "critical",
  };
  return mapping[condition] || "operational";
}

// Get hazard classes based on equipment type
function getHazardClasses(equipmentType) {
  const hazardMap = {
    "Fuel Dispenser": ["flammable", "electrical"],
    "ATG System": ["electrical"],
    "Submersible Pump": ["flammable", "electrical"],
    "Emergency Generator": ["flammable", "rotating_equipment"],
    "Vapor Recovery": ["flammable", "pressurized"],
    "Electrical Panel": ["electrical", "high_voltage"],
    "UST System": ["flammable", "confined_space"],
    "Fire Suppression": ["pressurized"],
  };
  return hazardMap[equipmentType] || [];
}

// Parse date from MM/DD/YYYY to YYYY-MM-DD
function parseDate(dateStr) {
  if (!dateStr) return "";
  const parts = dateStr.split("/");
  if (parts.length === 3) {
    const [month, day, year] = parts;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  return dateStr;
}

async function seedDatabase() {
  console.log("🌱 Starting database seed from CSV files...\n");
  console.log(`📡 Using Convex URL: ${CONVEX_URL}\n`);

  // Read CSV files
  const sitesPath = path.join(
    __dirname,
    "../documentation/sample source files/site_profile_database.csv"
  );
  const equipmentPath = path.join(
    __dirname,
    "../documentation/sample source files/equipment_asset_database (2).csv"
  );

  console.log("📂 Reading CSV files...");
  const sitesCSV = fs.readFileSync(sitesPath, "utf-8");
  const equipmentCSV = fs.readFileSync(equipmentPath, "utf-8");

  const sitesData = parseCSV(sitesCSV);
  const equipmentData = parseCSV(equipmentCSV);

  console.log(`   Found ${sitesData.length} sites`);
  console.log(`   Found ${equipmentData.length} equipment records\n`);

  // First, clear existing data (optional - comment out if you want to append)
  console.log("🗑️  Clearing existing data...");
  try {
    await client.mutation(api.seed.clearDatabase);
    console.log("   ✓ Database cleared\n");
  } catch (e) {
    console.log("   ⚠️  Could not clear database (may already be empty)\n");
  }

  // Insert sites
  console.log("🏢 Inserting sites...");
  const siteIdMap = new Map(); // Map Site_ID -> Convex ID
  let sitesInserted = 0;

  for (const site of sitesData) {
    try {
      const siteDoc = {
        name: `${site.Site_Type} - ${site.Location}`,
        code: site.Site_ID,
        location: {
          address: site.Location,
          city: site.Location.split(",")[0]?.trim() || "Unknown",
          state: site.State_Province,
          country: site.Country,
          // Note: No coordinates in CSV, could geocode later
        },
        climateZone: mapClimateZone(site.Climate_Zone),
        operationalProfile: {
          throughputTier: mapThroughputTier(site.Daily_Throughput_Gallons),
          operatingHours: mapOperatingHours(site.Operating_Hours),
          peakSeasons: ["summer"], // Default
        },
        jurisdictions: parseJurisdictions(site.Regulatory_Jurisdiction),
        // status is set automatically by the mutation
      };

      const siteId = await client.mutation(api.sites.create, siteDoc);
      siteIdMap.set(site.Site_ID, siteId);
      sitesInserted++;

      if (sitesInserted % 50 === 0) {
        console.log(`   Inserted ${sitesInserted}/${sitesData.length} sites...`);
      }
    } catch (e) {
      console.error(`   ❌ Failed to insert site ${site.Site_ID}:`, e.message);
    }
  }
  console.log(`   ✓ Inserted ${sitesInserted} sites\n`);

  // Insert equipment/assets
  console.log("⚙️  Inserting equipment/assets...");
  let assetsInserted = 0;
  let assetsSkipped = 0;

  for (const equipment of equipmentData) {
    const siteId = siteIdMap.get(equipment.Site_ID);

    if (!siteId) {
      assetsSkipped++;
      continue;
    }

    try {
      const assetDoc = {
        siteId,
        name: `${equipment.Equipment_Type} - ${equipment.Model}`,
        assetTag: equipment.Equipment_ID,
        equipmentClass: mapEquipmentClass(equipment.Equipment_Type),
        manufacturer: equipment.Manufacturer,
        model: equipment.Model,
        serialNumber: equipment.Serial_Number,
        installDate: parseDate(equipment.Installation_Date),
        hazardClasses: getHazardClasses(equipment.Equipment_Type),
        criticalityTier: mapCriticality(equipment.Criticality),
        // These are optional - mutation will generate random values
        // operatingHours, maxOperatingHours, cycles, maxCycles
        // conditionIndicators and status are set automatically
      };

      await client.mutation(api.assets.create, assetDoc);
      assetsInserted++;

      if (assetsInserted % 100 === 0) {
        console.log(
          `   Inserted ${assetsInserted}/${equipmentData.length} assets...`
        );
      }
    } catch (e) {
      console.error(
        `   ❌ Failed to insert asset ${equipment.Equipment_ID}:`,
        e.message
      );
    }
  }
  console.log(`   ✓ Inserted ${assetsInserted} assets`);
  if (assetsSkipped > 0) {
    console.log(`   ⚠️  Skipped ${assetsSkipped} assets (missing site reference)`);
  }

  console.log("\n✅ Database seeding complete!");
  console.log(`   Sites: ${sitesInserted}`);
  console.log(`   Assets: ${assetsInserted}`);
}

// Run the seed
seedDatabase().catch(console.error);
