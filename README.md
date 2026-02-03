# SOP Command Center

AI-powered Standard Operating Procedure generation platform for fuel retail operations. Transform your maintenance documentation with intelligent, context-aware SOPs that incorporate OEM specifications, regulatory requirements, and site-specific conditions.

## Overview

SOP Command Center uses a multi-agent AI architecture to generate comprehensive Standard Operating Procedures for fuel station equipment maintenance. The platform automates the creation of safety-compliant documentation while ensuring human oversight through structured review workflows.

### Key Capabilities

- **AI-Powered SOP Generation**: 5 specialized AI agents work together to create detailed, accurate procedures
- **Document Intelligence**: Upload OEM manuals, regulations, and internal standards for context-aware generation
- **Site & Asset Management**: Track equipment across locations with climate zones, throughput tiers, and hazard classifications
- **Risk-Based Review Workflows**: Automatic routing based on procedure risk level (HIGH/MEDIUM/LOW)
- **Regulatory Compliance**: Automatic mapping to EPA, OSHA, NFPA, and state requirements

## Features

### 5-Agent AI Pipeline

Each SOP is processed by specialized AI agents working in sequence:

1. **OEM Extraction Agent** - Extracts manufacturer-specific procedures, part numbers, torque specifications, and calibration steps from uploaded OEM manuals
2. **Regulatory Mapping Agent** - Maps procedures to EPA, OSHA, NFPA, and state regulations with proper citations
3. **Contextualization Agent** - Adapts procedures to site-specific conditions: climate zone, throughput tier, operational hours
4. **Draft Generation Agent** - Creates structured SOPs with numbered steps, warnings, PPE requirements, and safety checkpoints
5. **QA Validation Agent** - Reviews for completeness, safety gaps, regulatory compliance, and logical flow

### Site Management

Manage fuel station locations with characteristics that affect SOP generation:
- **Climate Zones**: Tropical, arid, temperate, continental, polar
- **Throughput Tiers**: High, medium, low volume (determines inspection frequency)
- **Jurisdictions**: Federal and state codes applicable to the location
- **Interactive Globe Map**: Visualize all sites geographically

### Asset Management

Track equipment with detailed specifications:
- **12 Equipment Classes**: Fuel Dispenser, ATG System, Electrical Panel, Tank, Pump, Generator, Vapor Recovery, POS System, Tank Monitor, Lighting, HVAC, Fire Suppression
- **Manufacturer & Model**: Links to relevant OEM documentation
- **Hazard Classifications**: Flammable, electrical, confined space triggers

### Document Management (RAG)

Upload reference materials for enhanced SOP quality:
- **OEM Manuals**: Part numbers, torque specs, calibration procedures, manufacturer warnings
- **Regulations**: Compliance citations, required intervals, documentation requirements
- **Internal Standards**: Company PPE standards, approval workflows, escalation procedures

Documents are processed using Retrieval-Augmented Generation (RAG):
1. PDFs uploaded and processed
2. Documents split into semantic chunks
3. Text converted to vector embeddings
4. Relevant sections retrieved during generation

### Review Workflow

Multi-stage approval with SLA tracking:

| Risk Level | Review Stages | Example Tasks |
|------------|---------------|---------------|
| **HIGH** | Safety → SME → EHS | Confined space, high voltage, hazardous materials |
| **MEDIUM** | SME → EHS | Standard maintenance with some hazards |
| **LOW** | SME Only | Basic inspections, visual checks |

Review SLAs:
- Safety Review: 48 hours
- SME Review: 48 hours
- EHS Review: 24 hours

### Ingest Report

Streamlined workflow for bulk asset creation from utility reports:

1. **Upload PDF** - Upload utility report PDFs (up to 50MB) containing site and equipment information
2. **Verify Site** - AI extracts address from page 1; link to existing site or create new
3. **Review Assets** - AI identifies all equipment with manufacturer and classification; edit as needed
4. **Generate SOPs** - Select assets and generate individual SOPs for each

Features:
- **Multi-Asset Extraction**: Extracts multiple pieces of equipment per page
- **AI Classification**: Automatically suggests equipment class and manufacturer
- **Confidence Scores**: Shows AI confidence level for each extraction
- **Inline Editing**: Correct AI suggestions before creating assets
- **Select All**: Bulk select/deselect assets for processing
- **Individual SOP Links**: Generate SOPs for each asset separately

### Additional Features

- **Batch Operations**: Generate multiple SOPs simultaneously
- **Reports & Analytics**: Track SOP coverage and review metrics
- **Chat Assistant**: Context-aware help throughout the platform
- **Dark Mode**: Full dark mode support

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **Database**: Convex (real-time backend)
- **Authentication**: Clerk
- **AI**: Google AI SDK (Gemini)
- **Maps**: Google Maps API, React Globe.gl
- **Charts**: Recharts

## Prerequisites

- Node.js 20.9+ (required for Next.js 16)
- pnpm (recommended)
- TypeScript 5.1.0+

## Quick Start

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd bp_sop_app
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Set up environment variables:**
   ```bash
   # Create .env.local with required variables (see .env.example)
   ```

4. **Run the development server:**
   ```bash
   pnpm dev
   ```

5. **Open [http://localhost:3000](http://localhost:3000)**

## Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm format` | Format code with Prettier |
| `pnpm seed` | Seed sites and equipment data (dev) |
| `pnpm seed:prod` | Seed data (production) |
| `pnpm seed:tasks` | Seed task templates (dev) |
| `pnpm seed:tasks:prod` | Seed task templates (production) |

## Project Structure

```
├── app/                          # Next.js App Router pages
│   ├── (dashboard)/              # Dashboard layout group
│   │   ├── page.tsx              # Home dashboard
│   │   ├── sites/                # Site management
│   │   ├── assets/               # Asset management
│   │   ├── documents/            # Document upload & RAG
│   │   ├── sops/                 # SOP listing & generation
│   │   │   ├── generate/         # SOP generation wizard
│   │   │   └── [id]/             # SOP detail view
│   │   ├── ingest/               # Ingest report workflow
│   │   │   └── new/              # New ingest wizard
│   │   ├── reviews/              # Review workflow
│   │   ├── reports/              # Analytics & reports
│   │   ├── batch/                # Batch operations
│   │   ├── settings/             # User settings
│   │   └── help/                 # Help & documentation
│   ├── sign-in/                  # Authentication
│   └── sign-up/                  # Registration
├── components/                   # React components
│   ├── ui/                       # shadcn/ui components
│   ├── layout/                   # Layout components
│   └── ...                       # Feature components
├── convex/                       # Convex backend
│   ├── schema.ts                 # Database schema
│   ├── sites.ts                  # Site mutations/queries
│   ├── assets.ts                 # Asset mutations/queries
│   ├── sops.ts                   # SOP mutations/queries
│   ├── ingestReports.ts          # Ingest report mutations/queries
│   ├── ingestReportAssets.ts     # Extracted asset mutations/queries
│   ├── ingestProcessor.ts        # PDF processing with Gemini AI
│   └── ...                       # Other backend logic
├── lib/                          # Utility functions
├── scripts/                      # Seed scripts
└── public/                       # Static assets
```

## Getting Started Guide

1. **Upload Reference Documents** - Add OEM manuals, regulations, and internal standards to the Documents page
2. **Review Sites & Assets** - Verify site climate zones, throughput tiers, and equipment hazard classifications
3. **Generate Your First SOP** - Select site → equipment → task template → generate
4. **Review & Approve** - High-risk SOPs go through Safety → SME → EHS review

## Deployment

This project includes a GitHub Actions workflow for deploying to Google App Engine. See the [deployment documentation](./documentation/DEPLOYMENT_GUIDE.md) for details.

## Documentation

- [CODING_STANDARDS.md](./CODING_STANDARDS.md) - Coding standards and best practices
- [TEMPLATE_GUIDE.md](./documentation/TEMPLATE_GUIDE.md) - Template customization guide
- [DEPLOYMENT_GUIDE.md](./documentation/DEPLOYMENT_GUIDE.md) - Deployment instructions

## License

This project is proprietary. All rights reserved.

