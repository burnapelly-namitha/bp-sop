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

// Real cities with coordinates for each state/country
const CITY_DATA = {
  // US States
  GA: [
    { city: "Atlanta", lat: 33.749, lng: -84.388 },
    { city: "Savannah", lat: 32.0809, lng: -81.0912 },
    { city: "Augusta", lat: 33.4735, lng: -82.0105 },
    { city: "Macon", lat: 32.8407, lng: -83.6324 },
  ],
  TX: [
    { city: "Houston", lat: 29.7604, lng: -95.3698 },
    { city: "Dallas", lat: 32.7767, lng: -96.797 },
    { city: "Austin", lat: 30.2672, lng: -97.7431 },
    { city: "San Antonio", lat: 29.4241, lng: -98.4936 },
  ],
  CA: [
    { city: "Los Angeles", lat: 34.0522, lng: -118.2437 },
    { city: "San Francisco", lat: 37.7749, lng: -122.4194 },
    { city: "San Diego", lat: 32.7157, lng: -117.1611 },
    { city: "Sacramento", lat: 38.5816, lng: -121.4944 },
  ],
  FL: [
    { city: "Miami", lat: 25.7617, lng: -80.1918 },
    { city: "Tampa", lat: 27.9506, lng: -82.4572 },
    { city: "Orlando", lat: 28.5383, lng: -81.3792 },
    { city: "Jacksonville", lat: 30.3322, lng: -81.6557 },
  ],
  NY: [
    { city: "New York City", lat: 40.7128, lng: -74.006 },
    { city: "Buffalo", lat: 42.8864, lng: -78.8784 },
    { city: "Albany", lat: 42.6526, lng: -73.7562 },
    { city: "Syracuse", lat: 43.0481, lng: -76.1474 },
  ],
  IL: [
    { city: "Chicago", lat: 41.8781, lng: -87.6298 },
    { city: "Springfield", lat: 39.7817, lng: -89.6501 },
    { city: "Peoria", lat: 40.6936, lng: -89.589 },
    { city: "Rockford", lat: 42.2711, lng: -89.094 },
  ],
  PA: [
    { city: "Philadelphia", lat: 39.9526, lng: -75.1652 },
    { city: "Pittsburgh", lat: 40.4406, lng: -79.9959 },
    { city: "Harrisburg", lat: 40.2732, lng: -76.8867 },
    { city: "Allentown", lat: 40.6084, lng: -75.4902 },
  ],
  AZ: [
    { city: "Phoenix", lat: 33.4484, lng: -112.074 },
    { city: "Tucson", lat: 32.2226, lng: -110.9747 },
    { city: "Mesa", lat: 33.4152, lng: -111.8315 },
    { city: "Scottsdale", lat: 33.4942, lng: -111.9261 },
  ],
  MI: [
    { city: "Detroit", lat: 42.3314, lng: -83.0458 },
    { city: "Grand Rapids", lat: 42.9634, lng: -85.6681 },
    { city: "Ann Arbor", lat: 42.2808, lng: -83.743 },
    { city: "Lansing", lat: 42.7325, lng: -84.5555 },
  ],
  WA: [
    { city: "Seattle", lat: 47.6062, lng: -122.3321 },
    { city: "Spokane", lat: 47.6588, lng: -117.426 },
    { city: "Tacoma", lat: 47.2529, lng: -122.4443 },
    { city: "Bellevue", lat: 47.6101, lng: -122.2015 },
  ],
  NC: [
    { city: "Charlotte", lat: 35.2271, lng: -80.8431 },
    { city: "Raleigh", lat: 35.7796, lng: -78.6382 },
    { city: "Greensboro", lat: 36.0726, lng: -79.792 },
    { city: "Durham", lat: 35.994, lng: -78.8986 },
  ],
  VA: [
    { city: "Virginia Beach", lat: 36.8529, lng: -75.978 },
    { city: "Richmond", lat: 37.5407, lng: -77.436 },
    { city: "Norfolk", lat: 36.8508, lng: -76.2859 },
    { city: "Arlington", lat: 38.8816, lng: -77.0910 },
  ],
  NJ: [
    { city: "Newark", lat: 40.7357, lng: -74.1724 },
    { city: "Jersey City", lat: 40.7178, lng: -74.0431 },
    { city: "Trenton", lat: 40.2171, lng: -74.7429 },
    { city: "Atlantic City", lat: 39.3643, lng: -74.4229 },
  ],
  WI: [
    { city: "Milwaukee", lat: 43.0389, lng: -87.9065 },
    { city: "Madison", lat: 43.0731, lng: -89.4012 },
    { city: "Green Bay", lat: 44.5133, lng: -88.0133 },
    { city: "Kenosha", lat: 42.5847, lng: -87.8212 },
  ],
  MO: [
    { city: "Kansas City", lat: 39.0997, lng: -94.5786 },
    { city: "St. Louis", lat: 38.627, lng: -90.1994 },
    { city: "Springfield", lat: 37.2090, lng: -93.2923 },
    { city: "Columbia", lat: 38.9517, lng: -92.3341 },
  ],
  MA: [
    { city: "Boston", lat: 42.3601, lng: -71.0589 },
    { city: "Worcester", lat: 42.2626, lng: -71.8023 },
    { city: "Springfield", lat: 42.1015, lng: -72.5898 },
    { city: "Cambridge", lat: 42.3736, lng: -71.1097 },
  ],
  IN: [
    { city: "Indianapolis", lat: 39.7684, lng: -86.1581 },
    { city: "Fort Wayne", lat: 41.0793, lng: -85.1394 },
    { city: "Evansville", lat: 37.9716, lng: -87.5711 },
    { city: "South Bend", lat: 41.6764, lng: -86.2520 },
  ],
  TN: [
    { city: "Nashville", lat: 36.1627, lng: -86.7816 },
    { city: "Memphis", lat: 35.1495, lng: -90.049 },
    { city: "Knoxville", lat: 35.9606, lng: -83.9207 },
    { city: "Chattanooga", lat: 35.0456, lng: -85.3097 },
  ],
  OH: [
    { city: "Columbus", lat: 39.9612, lng: -82.9988 },
    { city: "Cleveland", lat: 41.4993, lng: -81.6944 },
    { city: "Cincinnati", lat: 39.1031, lng: -84.512 },
    { city: "Toledo", lat: 41.6528, lng: -83.5379 },
  ],
  MD: [
    { city: "Baltimore", lat: 39.2904, lng: -76.6122 },
    { city: "Annapolis", lat: 38.9784, lng: -76.4922 },
    { city: "Rockville", lat: 39.084, lng: -77.1528 },
    { city: "Frederick", lat: 39.4143, lng: -77.4105 },
  ],
  // International
  Canada: [
    { city: "Toronto", lat: 43.6532, lng: -79.3832 },
    { city: "Vancouver", lat: 49.2827, lng: -123.1207 },
    { city: "Montreal", lat: 45.5017, lng: -73.5673 },
    { city: "Calgary", lat: 51.0447, lng: -114.0719 },
    { city: "Edmonton", lat: 53.5461, lng: -113.4938 },
    { city: "Ottawa", lat: 45.4215, lng: -75.6972 },
  ],
  Mexico: [
    { city: "Mexico City", lat: 19.4326, lng: -99.1332 },
    { city: "Guadalajara", lat: 20.6597, lng: -103.3496 },
    { city: "Monterrey", lat: 25.6866, lng: -100.3161 },
    { city: "Tijuana", lat: 32.5149, lng: -117.0382 },
  ],
  Australia: [
    { city: "Sydney", lat: -33.8688, lng: 151.2093 },
    { city: "Melbourne", lat: -37.8136, lng: 144.9631 },
    { city: "Brisbane", lat: -27.4698, lng: 153.0251 },
    { city: "Perth", lat: -31.9505, lng: 115.8605 },
  ],
  UK: [
    { city: "London", lat: 51.5074, lng: -0.1278 },
    { city: "Manchester", lat: 53.4808, lng: -2.2426 },
    { city: "Birmingham", lat: 52.4862, lng: -1.8904 },
    { city: "Glasgow", lat: 55.8642, lng: -4.2518 },
  ],
  Germany: [
    { city: "Berlin", lat: 52.52, lng: 13.405 },
    { city: "Munich", lat: 48.1351, lng: 11.582 },
    { city: "Hamburg", lat: 53.5511, lng: 9.9937 },
    { city: "Frankfurt", lat: 50.1109, lng: 8.6821 },
  ],
  France: [
    { city: "Paris", lat: 48.8566, lng: 2.3522 },
    { city: "Marseille", lat: 43.2965, lng: 5.3698 },
    { city: "Lyon", lat: 45.764, lng: 4.8357 },
    { city: "Toulouse", lat: 43.6047, lng: 1.4442 },
  ],
  Japan: [
    { city: "Tokyo", lat: 35.6762, lng: 139.6503 },
    { city: "Osaka", lat: 34.6937, lng: 135.5023 },
    { city: "Yokohama", lat: 35.4437, lng: 139.638 },
    { city: "Nagoya", lat: 35.1815, lng: 136.9066 },
  ],
  Brazil: [
    { city: "São Paulo", lat: -23.5505, lng: -46.6333 },
    { city: "Rio de Janeiro", lat: -22.9068, lng: -43.1729 },
    { city: "Brasília", lat: -15.8267, lng: -47.9218 },
    { city: "Salvador", lat: -12.9714, lng: -38.5014 },
  ],
  India: [
    { city: "Mumbai", lat: 19.076, lng: 72.8777 },
    { city: "Delhi", lat: 28.7041, lng: 77.1025 },
    { city: "Bangalore", lat: 12.9716, lng: 77.5946 },
    { city: "Chennai", lat: 13.0827, lng: 80.2707 },
  ],
  "South Africa": [
    { city: "Johannesburg", lat: -26.2041, lng: 28.0473 },
    { city: "Cape Town", lat: -33.9249, lng: 18.4241 },
    { city: "Durban", lat: -29.8587, lng: 31.0218 },
    { city: "Pretoria", lat: -25.7479, lng: 28.2293 },
  ],
  Spain: [
    { city: "Madrid", lat: 40.4168, lng: -3.7038 },
    { city: "Barcelona", lat: 41.3851, lng: 2.1734 },
    { city: "Valencia", lat: 39.4699, lng: -0.3763 },
    { city: "Seville", lat: 37.3891, lng: -5.9845 },
  ],
  UAE: [
    { city: "Dubai", lat: 25.2048, lng: 55.2708 },
    { city: "Abu Dhabi", lat: 24.4539, lng: 54.3773 },
  ],
};

// Track used cities per state to distribute evenly
const cityIndexMap = {};

// Get a real city with coordinates for a given state/country
function getRealCityData(state, country) {
  // Determine the key (use state for USA, country for others)
  let key = state;
  if (country !== "USA") {
    key = country;
  }

  const cities = CITY_DATA[key];
  if (!cities || cities.length === 0) {
    // Fallback with some offset based on key hash
    return {
      city: `${country} Site`,
      lat: 40 + (key.charCodeAt(0) % 20) - 10,
      lng: -100 + (key.charCodeAt(1) || 0) % 60,
    };
  }

  // Rotate through cities for variety
  if (!cityIndexMap[key]) {
    cityIndexMap[key] = 0;
  }
  const cityData = cities[cityIndexMap[key] % cities.length];
  cityIndexMap[key]++;

  // Add small random offset to spread markers (within ~10 miles)
  const latOffset = (Math.random() - 0.5) * 0.15;
  const lngOffset = (Math.random() - 0.5) * 0.15;

  return {
    city: cityData.city,
    lat: cityData.lat + latOffset,
    lng: cityData.lng + lngOffset,
  };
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
      // Get real city data with coordinates
      const cityData = getRealCityData(site.State_Province, site.Country);

      const siteDoc = {
        name: `${site.Site_Type} - ${cityData.city}`,
        code: site.Site_ID,
        location: {
          address: `${site.Site_Type}, ${cityData.city}`,
          city: cityData.city,
          state: site.State_Province,
          country: site.Country,
          coordinates: {
            lat: cityData.lat,
            lng: cityData.lng,
          },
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

  // ==========================================================================
  // TASK TEMPLATES
  // ==========================================================================
  console.log("\n📋 Inserting task templates...");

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
      description:
        "Emergency procedure for fuel leak detection and containment",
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
      description: "Verify probe calibration and accuracy against manual measurements",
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
      description: "Verify POS connectivity, transaction processing, and receipt printing",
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
      description: "Complete certification and regulatory compliance verification",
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
      description:
        "Clean fixtures, check wiring, verify photocell operation",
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
      description:
        "Visual inspection of fire suppression system components",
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

  let templatesInserted = 0;
  for (const template of taskTemplates) {
    try {
      await client.mutation(api.taskTemplates.create, template);
      templatesInserted++;
    } catch (e) {
      console.error(`   ❌ Failed to insert template ${template.name}:`, e.message);
    }
  }
  console.log(`   ✓ Inserted ${templatesInserted} task templates`);

  console.log("\n✅ Database seeding complete!");
  console.log(`   Sites: ${sitesInserted}`);
  console.log(`   Assets: ${assetsInserted}`);
  console.log(`   Task Templates: ${templatesInserted}`);
}

// Run the seed
seedDatabase().catch(console.error);
