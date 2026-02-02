import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

// Use dev Convex URL by default, or override with env var
const CONVEX_URL =
  process.env.CONVEX_URL || "https://agile-puffin-715.convex.cloud";

const client = new ConvexHttpClient(CONVEX_URL);

// New sites with maintenance/inactive status in diverse locations
const NEW_SITES = [
  // Maintenance sites - undergoing upgrades or repairs
  {
    name: "Travel Center - Anchorage",
    code: "AK-ANC-001",
    location: {
      address: "Travel Center, Anchorage",
      city: "Anchorage",
      state: "AK",
      country: "USA",
      coordinates: { lat: 61.2181, lng: -149.9003 },
    },
    climateZone: "polar",
    operationalProfile: {
      throughputTier: "medium",
      operatingHours: "24/7",
      peakSeasons: ["summer"],
    },
    jurisdictions: ["FEDERAL", "AK"],
    status: "maintenance",
  },
  {
    name: "Truck Stop - Honolulu",
    code: "HI-HNL-001",
    location: {
      address: "Truck Stop, Honolulu",
      city: "Honolulu",
      state: "HI",
      country: "USA",
      coordinates: { lat: 21.3069, lng: -157.8583 },
    },
    climateZone: "tropical",
    operationalProfile: {
      throughputTier: "high",
      operatingHours: "24/7",
      peakSeasons: ["winter"],
    },
    jurisdictions: ["FEDERAL", "HI"],
    status: "maintenance",
  },
  {
    name: "Service Station - Denver",
    code: "CO-DEN-001",
    location: {
      address: "Service Station, Denver",
      city: "Denver",
      state: "CO",
      country: "USA",
      coordinates: { lat: 39.7392, lng: -104.9903 },
    },
    climateZone: "continental",
    operationalProfile: {
      throughputTier: "high",
      operatingHours: "extended",
      peakSeasons: ["summer", "winter"],
    },
    jurisdictions: ["FEDERAL", "CO"],
    status: "maintenance",
  },
  {
    name: "Highway Station - Salt Lake City",
    code: "UT-SLC-001",
    location: {
      address: "Highway Station, Salt Lake City",
      city: "Salt Lake City",
      state: "UT",
      country: "USA",
      coordinates: { lat: 40.7608, lng: -111.891 },
    },
    climateZone: "arid",
    operationalProfile: {
      throughputTier: "medium",
      operatingHours: "24/7",
      peakSeasons: ["summer"],
    },
    jurisdictions: ["FEDERAL", "UT"],
    status: "maintenance",
  },
  {
    name: "Travel Plaza - Albuquerque",
    code: "NM-ABQ-001",
    location: {
      address: "Travel Plaza, Albuquerque",
      city: "Albuquerque",
      state: "NM",
      country: "USA",
      coordinates: { lat: 35.0844, lng: -106.6504 },
    },
    climateZone: "arid",
    operationalProfile: {
      throughputTier: "medium",
      operatingHours: "24/7",
      peakSeasons: ["summer"],
    },
    jurisdictions: ["FEDERAL", "NM"],
    status: "maintenance",
  },
  {
    name: "Retail Station - Portland",
    code: "OR-PDX-001",
    location: {
      address: "Retail Station, Portland",
      city: "Portland",
      state: "OR",
      country: "USA",
      coordinates: { lat: 45.5152, lng: -122.6784 },
    },
    climateZone: "temperate",
    operationalProfile: {
      throughputTier: "high",
      operatingHours: "extended",
      peakSeasons: ["summer"],
    },
    jurisdictions: ["FEDERAL", "OR"],
    status: "maintenance",
  },
  {
    name: "Express Stop - Las Vegas",
    code: "NV-LAS-001",
    location: {
      address: "Express Stop, Las Vegas",
      city: "Las Vegas",
      state: "NV",
      country: "USA",
      coordinates: { lat: 36.1699, lng: -115.1398 },
    },
    climateZone: "arid",
    operationalProfile: {
      throughputTier: "high",
      operatingHours: "24/7",
      peakSeasons: ["winter"],
    },
    jurisdictions: ["FEDERAL", "NV"],
    status: "maintenance",
  },
  {
    name: "Truck Stop - Oklahoma City",
    code: "OK-OKC-001",
    location: {
      address: "Truck Stop, Oklahoma City",
      city: "Oklahoma City",
      state: "OK",
      country: "USA",
      coordinates: { lat: 35.4676, lng: -97.5164 },
    },
    climateZone: "temperate",
    operationalProfile: {
      throughputTier: "high",
      operatingHours: "24/7",
      peakSeasons: ["summer"],
    },
    jurisdictions: ["FEDERAL", "OK"],
    status: "maintenance",
  },
  {
    name: "Service Center - Minneapolis",
    code: "MN-MSP-001",
    location: {
      address: "Service Center, Minneapolis",
      city: "Minneapolis",
      state: "MN",
      country: "USA",
      coordinates: { lat: 44.9778, lng: -93.265 },
    },
    climateZone: "continental",
    operationalProfile: {
      throughputTier: "medium",
      operatingHours: "extended",
      peakSeasons: ["summer"],
    },
    jurisdictions: ["FEDERAL", "MN"],
    status: "maintenance",
  },
  {
    name: "Highway Plaza - New Orleans",
    code: "LA-MSY-001",
    location: {
      address: "Highway Plaza, New Orleans",
      city: "New Orleans",
      state: "LA",
      country: "USA",
      coordinates: { lat: 29.9511, lng: -90.0715 },
    },
    climateZone: "tropical",
    operationalProfile: {
      throughputTier: "high",
      operatingHours: "24/7",
      peakSeasons: ["spring"],
    },
    jurisdictions: ["FEDERAL", "LA"],
    status: "maintenance",
  },

  // Inactive sites - temporarily closed or decommissioned
  {
    name: "Closed Station - Detroit Suburb",
    code: "MI-DET-002",
    location: {
      address: "Closed Station, Dearborn",
      city: "Dearborn",
      state: "MI",
      country: "USA",
      coordinates: { lat: 42.3223, lng: -83.1763 },
    },
    climateZone: "continental",
    operationalProfile: {
      throughputTier: "low",
      operatingHours: "standard",
      peakSeasons: [],
    },
    jurisdictions: ["FEDERAL", "MI"],
    status: "inactive",
  },
  {
    name: "Decommissioned Plaza - Birmingham",
    code: "AL-BHM-001",
    location: {
      address: "Decommissioned Plaza, Birmingham",
      city: "Birmingham",
      state: "AL",
      country: "USA",
      coordinates: { lat: 33.5207, lng: -86.8025 },
    },
    climateZone: "temperate",
    operationalProfile: {
      throughputTier: "low",
      operatingHours: "standard",
      peakSeasons: [],
    },
    jurisdictions: ["FEDERAL", "AL"],
    status: "inactive",
  },
  {
    name: "Seasonal Station - Boise",
    code: "ID-BOI-001",
    location: {
      address: "Seasonal Station, Boise",
      city: "Boise",
      state: "ID",
      country: "USA",
      coordinates: { lat: 43.615, lng: -116.2023 },
    },
    climateZone: "continental",
    operationalProfile: {
      throughputTier: "low",
      operatingHours: "standard",
      peakSeasons: ["summer"],
    },
    jurisdictions: ["FEDERAL", "ID"],
    status: "inactive",
  },
  {
    name: "Closed Retail - Little Rock",
    code: "AR-LIT-001",
    location: {
      address: "Closed Retail, Little Rock",
      city: "Little Rock",
      state: "AR",
      country: "USA",
      coordinates: { lat: 34.7465, lng: -92.2896 },
    },
    climateZone: "temperate",
    operationalProfile: {
      throughputTier: "low",
      operatingHours: "standard",
      peakSeasons: [],
    },
    jurisdictions: ["FEDERAL", "AR"],
    status: "inactive",
  },
  {
    name: "Mothballed Station - Omaha",
    code: "NE-OMA-001",
    location: {
      address: "Mothballed Station, Omaha",
      city: "Omaha",
      state: "NE",
      country: "USA",
      coordinates: { lat: 41.2565, lng: -95.9345 },
    },
    climateZone: "continental",
    operationalProfile: {
      throughputTier: "low",
      operatingHours: "standard",
      peakSeasons: [],
    },
    jurisdictions: ["FEDERAL", "NE"],
    status: "inactive",
  },
  {
    name: "Suspended Operations - Des Moines",
    code: "IA-DSM-001",
    location: {
      address: "Suspended Operations, Des Moines",
      city: "Des Moines",
      state: "IA",
      country: "USA",
      coordinates: { lat: 41.5868, lng: -93.625 },
    },
    climateZone: "continental",
    operationalProfile: {
      throughputTier: "medium",
      operatingHours: "standard",
      peakSeasons: [],
    },
    jurisdictions: ["FEDERAL", "IA"],
    status: "inactive",
  },
  {
    name: "Closed Travel Center - Wichita",
    code: "KS-ICT-001",
    location: {
      address: "Closed Travel Center, Wichita",
      city: "Wichita",
      state: "KS",
      country: "USA",
      coordinates: { lat: 37.6872, lng: -97.3301 },
    },
    climateZone: "continental",
    operationalProfile: {
      throughputTier: "medium",
      operatingHours: "standard",
      peakSeasons: [],
    },
    jurisdictions: ["FEDERAL", "KS"],
    status: "inactive",
  },
  {
    name: "Decommissioned Stop - Jackson",
    code: "MS-JAN-001",
    location: {
      address: "Decommissioned Stop, Jackson",
      city: "Jackson",
      state: "MS",
      country: "USA",
      coordinates: { lat: 32.2988, lng: -90.1848 },
    },
    climateZone: "temperate",
    operationalProfile: {
      throughputTier: "low",
      operatingHours: "standard",
      peakSeasons: [],
    },
    jurisdictions: ["FEDERAL", "MS"],
    status: "inactive",
  },
  {
    name: "Closed Express - Sioux Falls",
    code: "SD-FSD-001",
    location: {
      address: "Closed Express, Sioux Falls",
      city: "Sioux Falls",
      state: "SD",
      country: "USA",
      coordinates: { lat: 43.5446, lng: -96.7311 },
    },
    climateZone: "continental",
    operationalProfile: {
      throughputTier: "low",
      operatingHours: "standard",
      peakSeasons: [],
    },
    jurisdictions: ["FEDERAL", "SD"],
    status: "inactive",
  },
  {
    name: "Abandoned Station - Fargo",
    code: "ND-FAR-001",
    location: {
      address: "Abandoned Station, Fargo",
      city: "Fargo",
      state: "ND",
      country: "USA",
      coordinates: { lat: 46.8772, lng: -96.7898 },
    },
    climateZone: "continental",
    operationalProfile: {
      throughputTier: "low",
      operatingHours: "standard",
      peakSeasons: [],
    },
    jurisdictions: ["FEDERAL", "ND"],
    status: "inactive",
  },
];

async function seedInactiveSites() {
  console.log("🌱 Adding 20 maintenance/inactive sites...\n");
  console.log(`📡 Using Convex URL: ${CONVEX_URL}\n`);

  let sitesInserted = 0;
  let sitesFailed = 0;

  for (const site of NEW_SITES) {
    try {
      // Insert site with all fields including status
      const now = Date.now();

      // We need to use a direct insert or a mutation that accepts status
      // Since sites.create always sets status to "active", we'll use the db directly
      // Actually, we need to modify the create mutation or add a new one
      // For now, let's create them and then update the status

      const { status, ...siteWithoutStatus } = site;

      // Create the site (will be created as active)
      const siteId = await client.mutation(api.sites.create, siteWithoutStatus);

      // Update to the desired status
      await client.mutation(api.sites.update, {
        id: siteId,
        status: status,
      });

      sitesInserted++;
      console.log(`   ✓ Created ${site.name} (${status})`);
    } catch (e) {
      sitesFailed++;
      console.error(`   ❌ Failed to insert ${site.name}:`, e.message);
    }
  }

  console.log(`\n✅ Seeding complete!`);
  console.log(`   Sites created: ${sitesInserted}`);
  if (sitesFailed > 0) {
    console.log(`   Sites failed: ${sitesFailed}`);
  }
}

// Run the seed
seedInactiveSites().catch(console.error);
