import fs from "fs"
import path from "path"

// Read the original app.yaml
const appYamlPath = path.resolve("app.yaml")
let content = fs.readFileSync(appYamlPath, "utf8")

// Define secrets to inject
// Note: We use the same env var names as the GitHub Secrets
const secrets = {
  PLACEHOLDER_GOOGLE_GENERATIVE_AI_API_KEY: process.env.GEMINI_API_KEY,
  PLACEHOLDER_CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
}

// Validate and Inject
let missingKeys = []
for (const [placeholder, value] of Object.entries(secrets)) {
  if (!value) {
    missingKeys.push(placeholder)
  } else {
    content = content.replace(placeholder, value)
  }
}

if (missingKeys.length > 0) {
  console.warn(
    `WARNING: Missing environment variables for: ${missingKeys.join(", ")}`
  )
  // We don't exit(1) here to allow for dry-runs or partial envs,
  // but in a real CI this might cause the deployment to fail later if the secret is strictly required.
}

// Write the temp file
fs.writeFileSync("app-temp.yaml", content)
console.log("✅ Successfully created app-temp.yaml with injected secrets.")
