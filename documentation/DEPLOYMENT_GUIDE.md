# Google App Engine Deployment Guide

This document outlines the deployment process for the application using GitHub Actions and Google App Engine (GAE). It includes instructions on how to replicate this setup and change the service name for different environments or applications.

## 1. Prerequisites

Before setting up the deployment, ensure you have the following:

### Google Cloud Platform (GCP)

**GCP Project**: Must have access to our Emerging Tech Innovation GCP project (`ynticjl-americastechnologyin`) for prototyping projects. All prototyping projects must be deployed to this GCP project.

### GitHub Repository

You will need to create a new private GitHub repository for your project using your Accenture Github Account. This repository will be used to store your code and deploy your application to Google App Engine. It can be stored into your personal space (until we are able to establish our own Github organization).

### Latest Starter Project

The latest starter project can be found at: https://github.com/samuel-yang1/eti-starter-project

---

## 2. Configuration Files

The deployment relies on three key files in your codebase.

### A. `app.yaml`

Located at the root of the project, this file defines the App Engine service configuration.

```yaml
runtime: nodejs20
service: eti-starter-project # <--- THIS IS THE SERVICE NAME (YOU MUST CHANGE THIS TO A UNIQUE SERVICE NAME)
instance_class: F1

env_variables:
  GOOGLE_GENERATIVE_AI_API_KEY: "PLACEHOLDER_GOOGLE_GENERATIVE_AI_API_KEY"

handlers:
  - url: /.*
    script: auto
```

### B. `.github/workflows/deploy.yml`

This GitHub Actions workflow handles the build and deployment process.

**Key Steps:**

1.  **Install dependencies**: Uses `pnpm`.
2.  **Build**: Runs `pnpm run build` with environment variables injected from secrets.
3.  **Auth**: Authenticates with GCP using the Service Account key.
4.  **Inject Secrets**: Runs a Node.js script (`scripts/create-app.mjs`) to inject secrets into a temporary `app-temp.yaml`.
5.  **Deploy**: Runs `gcloud app deploy` using the temporary YAML file.

### C. `scripts/create-app.mjs`

This Node.js script reads `app.yaml`, replaces the `PLACEHOLDER_` strings with actual values from the environment (populated by GitHub Secrets in the workflow), and writes a secure `app-temp.yaml` for deployment. This prevents committing secrets to the repo.

```javascript
import fs from "fs"
import path from "path"

// Read the original app.yaml
const appYamlPath = path.resolve("app.yaml")
let content = fs.readFileSync(appYamlPath, "utf8")

// Define secrets to inject
const secrets = {
  PLACEHOLDER_GOOGLE_GENERATIVE_AI_API_KEY: process.env.GEMINI_API_KEY,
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
}

// Write the temp file
fs.writeFileSync("app-temp.yaml", content)
console.log("✅ Successfully created app-temp.yaml with injected secrets.")
```

---

## 3. How to Replicate & Change Service Name

To deploy a new instance of this app or deploy to a different service (e.g., `staging` vs `prod`):

### Step 1: Configure GitHub Secrets

In your GitHub repository, go to **Settings > Secrets and variables > Actions** and add the following repository secrets:

| Secret Name      | Description                                     |
| :--------------- | :---------------------------------------------- |
| `GCP_PROJECT_ID` | Must be: `ynticjl-americastechnologyin`         |
| `GCP_SA_KEY`     | Contact your ETI specific contact for this key. |
| `GEMINI_API_KEY` | Contact your ETI specific contact for this key. |

### Step 2: Change the Service Name

To deploy to a new service (e.g., changing from `eti-starter-project` to `model-staging`):

1.  Open `app.yaml`.
2.  Locate the `service` key.
3.  Update the value to your desired name.

**Example Change:**

```diff
 runtime: nodejs20
-service: eti-starter-project
+service: my-project
 instance_class: F1
```

**Note**: Do NOT deploy to the **default** service, make sure that the `service: ...` line is not removed. Always set to the value of your service.

### Step 3: Deployment

Simply push code to the `main` branch (or manually trigger the workflow if `workflow_dispatch` is enabled).

```bash
git push origin main
```

The workflow will:

1.  Read your modified `app.yaml`.
2.  Inject the secrets via `scripts/create-app.mjs`.
3.  Deploy to `https://<your-new-service-name>-dot-<your-project-id>.appspot.com`.

---

## 4. Troubleshooting

### Environment Variables Not Showing

If your app isn't seeing the env vars:

1.  Check `scripts/create-app.mjs`. Ensure the mapping matches your secret names:
    ```javascript
    const secrets = {
      // Ensure the key here matches the Secret name injected in deploy.yml
      PLACEHOLDER_GOOGLE_GENERATIVE_AI_API_KEY: process.env.GEMINI_API_KEY,
    }
    ```
2.  Check `deploy.yml`. Ensure the `env` section in the "Deploy to App Engine" step maps the secrets to the env vars expected by the script.

### Deployment Fails to Authenticate

- Verify `GCP_SA_KEY` is the full JSON content, including brackets `{}`.
- Ensure the Service Account has `App Engine Deployer` and `Storage Object Creator` roles.
