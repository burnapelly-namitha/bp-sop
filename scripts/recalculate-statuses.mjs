import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

// Use Convex URL from env or default to production
const CONVEX_URL =
  process.env.CONVEX_URL || "https://gregarious-kudu-30.convex.cloud";

const client = new ConvexHttpClient(CONVEX_URL);

async function recalculateStatuses() {
  console.log("🔄 Recalculating asset statuses...\n");
  console.log(`📡 Using Convex URL: ${CONVEX_URL}\n`);

  try {
    const result = await client.mutation(api.assets.recalculateStatuses, {});
    console.log("✅ Status recalculation complete!");
    console.log(`   Total assets: ${result.total}`);
    console.log(`   Operational: ${result.counts.operational}`);
    console.log(`   Warning: ${result.counts.warning}`);
    console.log(`   Critical: ${result.counts.critical}`);
    console.log(`   Offline: ${result.counts.offline}`);
  } catch (e) {
    console.error("❌ Failed to recalculate statuses:", e.message);
  }
}

recalculateStatuses().catch(console.error);
