# BP SOP Command Center - Refactoring & Extension Plan

**Version:** 1.0
**Date:** January 30, 2026
**Status:** Draft for Review

---

## Executive Summary

This plan outlines a phased approach to transform the current BP SOP Command Center from a basic asset catalog application into a comprehensive AI-powered SOP generation system. The refactoring leverages the existing **Convex** backend and **Gemini AI** integration while introducing modern UX patterns, multi-agent orchestration, and safety-critical governance workflows.

### Current State Assessment
- ✅ **Working:** Asset catalog CRUD, Convex integration, Gemini AI framework, Clerk auth, shadcn/ui components
- ⚠️ **Placeholder:** SOP generation buttons, Chat assistant, Document upload
- ❌ **Missing:** Multi-agent pipeline, approval workflows, document ingestion, batch processing, output formats

### Technology Decision: Gemini vs CrewAI

**Recommendation:** Stay with **Gemini 3 Flash Preview** (`gemini-3-flash-preview`) orchestrated via **Convex functions**.

| Consideration | Gemini + Convex | CrewAI |
|---------------|-----------------|--------|
| Stack simplicity | ✅ Single AI provider | ❌ Additional framework |
| Real-time updates | ✅ Native via Convex subscriptions | ⚠️ Requires polling/websockets |
| Cost control | ✅ Direct API calls | ⚠️ Framework overhead |
| Auditability | ✅ Full control of prompts/logs | ⚠️ Abstracted internals |
| Latency | ✅ Direct calls, no orchestrator layer | ⚠️ Framework introduces delays |

**Rationale:** The multi-agent workflow described in the BRD (5 sequential agents) can be elegantly implemented as a **Convex action pipeline** with explicit state transitions, providing full observability and audit trails without introducing framework complexity.

---

## Modularity & Extensibility Principles

The architecture is designed with **clear separation of concerns** to allow independent changes to UI, workflow logic, AI providers, and output formats.

### Layer Separation

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            PRESENTATION LAYER                               │
│   • React components (swappable: could be Vue, Svelte, mobile app)          │
│   • No business logic - only renders data and dispatches actions            │
│   • Uses hooks that abstract Convex calls                                   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼ Hooks API (useSOPGeneration, useReview, etc.)
┌─────────────────────────────────────────────────────────────────────────────┐
│                            APPLICATION LAYER                                │
│   • Custom React hooks (lib/hooks/)                                         │
│   • State machines for complex flows (wizard, review)                       │
│   • Translates UI actions → Convex mutations/actions                        │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼ Convex API (queries, mutations, actions)
┌─────────────────────────────────────────────────────────────────────────────┐
│                             DOMAIN LAYER                                    │
│   • Convex functions (queries, mutations, actions)                          │
│   • Business rules (classification, workflow transitions)                   │
│   • Orchestration logic (generation pipeline)                               │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼ Adapters (AI, Storage, Auth)
┌─────────────────────────────────────────────────────────────────────────────┐
│                          INFRASTRUCTURE LAYER                               │
│   • AI Provider adapter (Gemini - swappable to OpenAI, Claude, etc.)        │
│   • Document parser adapter (PDF.js - swappable)                            │
│   • Output renderer adapter (React-PDF - swappable)                         │
│   • Auth adapter (Clerk - swappable)                                        │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Swappable Components

| Component | Interface | Current Implementation | Alternative Options |
|-----------|-----------|----------------------|---------------------|
| **AI Provider** | `AIProvider` | Gemini 3 Flash | OpenAI GPT-4, Claude, local LLM |
| **UI Framework** | Hooks + Data contracts | Next.js + React | Remix, Vue, React Native |
| **PDF Parser** | `DocumentParser` | PDF.js | Apache Tika, AWS Textract |
| **Output Renderer** | `OutputRenderer` | React-PDF | Puppeteer, Prince XML |
| **Auth** | `AuthProvider` | Clerk | Auth0, NextAuth, Supabase Auth |
| **Vector Search** | `VectorStore` | Convex + Gemini embeddings | Pinecone, Weaviate, pgvector |

### Adapter Pattern for AI Provider

```typescript
// lib/ai/types.ts - AI Provider Interface
export interface AIProvider {
  generateText(prompt: string, options?: GenerateOptions): Promise<GenerateResult>;
  generateStructured<T>(prompt: string, schema: ZodSchema<T>): Promise<T>;
  generateEmbedding(text: string): Promise<number[]>;
  generateEmbeddings(texts: string[]): Promise<number[][]>;
}

export interface GenerateOptions {
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  responseFormat?: "text" | "json";
}

export interface GenerateResult {
  text: string;
  usage: { inputTokens: number; outputTokens: number };
  finishReason: string;
}

// lib/ai/providers/gemini.ts - Gemini Implementation
export class GeminiProvider implements AIProvider {
  private client: GoogleGenerativeAI;
  private model = "gemini-3-flash-preview";

  async generateText(prompt: string, options?: GenerateOptions): Promise<GenerateResult> {
    // Gemini-specific implementation
  }

  async generateStructured<T>(prompt: string, schema: ZodSchema<T>): Promise<T> {
    // Gemini-specific structured output
  }

  async generateEmbedding(text: string): Promise<number[]> {
    // Gemini embedding model
  }
}

// lib/ai/providers/openai.ts - OpenAI Implementation (for future swap)
export class OpenAIProvider implements AIProvider {
  // Same interface, different implementation
}

// lib/ai/index.ts - Factory
export function createAIProvider(config: AIConfig): AIProvider {
  switch (config.provider) {
    case "gemini": return new GeminiProvider(config);
    case "openai": return new OpenAIProvider(config);
    case "anthropic": return new AnthropicProvider(config);
    default: throw new Error(`Unknown AI provider: ${config.provider}`);
  }
}
```

### Configurable Workflow Engine

The approval workflow is **data-driven**, not hardcoded:

```typescript
// lib/workflows/types.ts - Workflow Definition
export interface WorkflowDefinition {
  id: string;
  name: string;
  stages: WorkflowStage[];
  transitions: WorkflowTransition[];
}

export interface WorkflowStage {
  id: string;
  name: string;
  requiredRole: string;
  checklist: ChecklistItem[];
  autoAdvanceCondition?: (sop: SOP, review: Review) => boolean;
}

export interface WorkflowTransition {
  from: string;
  to: string;
  trigger: "approve" | "reject" | "revision" | "auto";
  guard?: (context: WorkflowContext) => boolean;
}

// lib/workflows/definitions.ts - Workflow Configurations
export const WORKFLOWS: Record<string, WorkflowDefinition> = {
  safety_critical: {
    id: "safety_critical",
    name: "Safety-Critical Review",
    stages: [
      { id: "safety_review", name: "Safety Review", requiredRole: "safety_specialist", checklist: SAFETY_CHECKLIST },
      { id: "sme_review", name: "SME Review", requiredRole: "sme", checklist: SME_CHECKLIST },
      { id: "ehs_review", name: "EHS Review", requiredRole: "ehs_manager", checklist: EHS_CHECKLIST },
    ],
    transitions: [
      { from: "draft", to: "safety_review", trigger: "auto" },
      { from: "safety_review", to: "sme_review", trigger: "approve" },
      { from: "sme_review", to: "ehs_review", trigger: "approve" },
      { from: "ehs_review", to: "approved", trigger: "approve" },
      { from: "*", to: "draft", trigger: "revision" },
      { from: "*", to: "rejected", trigger: "reject" },
    ],
  },
  standard: {
    id: "standard",
    name: "Standard Review",
    stages: [
      { id: "sme_review", name: "SME Review", requiredRole: "sme", checklist: SME_CHECKLIST },
    ],
    transitions: [
      { from: "draft", to: "sme_review", trigger: "auto" },
      { from: "sme_review", to: "approved", trigger: "approve" },
    ],
  },
  expedited: {
    id: "expedited",
    name: "Expedited (Low Risk)",
    stages: [], // No review required
    transitions: [
      { from: "draft", to: "approved", trigger: "auto", guard: (ctx) => ctx.sop.riskTier === "LOW" },
    ],
  },
  // ADD YOUR CUSTOM WORKFLOWS HERE
};
```

### Pluggable Agent Pipeline

Each agent is an independent module with a standard interface:

```typescript
// lib/ai/agents/types.ts - Agent Interface
export interface SOPAgent {
  name: string;
  version: string;
  execute(context: AgentContext): Promise<AgentResult>;
}

export interface AgentContext {
  sopId: string;
  site: Site;
  asset: Asset;
  task: TaskTemplate;
  previousResults: Record<string, AgentResult>;
  retriever: DocumentRetriever;
  ai: AIProvider;
}

export interface AgentResult {
  success: boolean;
  data: unknown;
  decisions: AIDecision[];
  citations: Citation[];
  errors?: string[];
}

// convex/generation/agents/registry.ts - Agent Registry
export const AGENT_REGISTRY: Record<string, () => SOPAgent> = {
  oem_extraction: () => new OEMExtractionAgent(),
  regulatory_mapping: () => new RegulatoryMappingAgent(),
  contextualization: () => new ContextualizationAgent(),
  draft_generation: () => new DraftGenerationAgent(),
  qa_validation: () => new QAValidationAgent(),
  // ADD CUSTOM AGENTS HERE
};

// convex/generation/orchestrator.ts - Configurable Pipeline
export const DEFAULT_PIPELINE = [
  "oem_extraction",
  "regulatory_mapping",
  "contextualization",
  "draft_generation",
  "qa_validation",
];

export async function runPipeline(
  ctx: ActionCtx,
  sopId: string,
  pipeline: string[] = DEFAULT_PIPELINE
) {
  const results: Record<string, AgentResult> = {};

  for (const agentName of pipeline) {
    const agent = AGENT_REGISTRY[agentName]();
    const context = await buildAgentContext(ctx, sopId, results);

    await updateProgress(ctx, sopId, agentName, "running");
    results[agentName] = await agent.execute(context);
    await updateProgress(ctx, sopId, agentName, "complete");

    // Log all decisions
    for (const decision of results[agentName].decisions) {
      await logDecision(ctx, sopId, agentName, decision);
    }
  }

  return results;
}
```

### UI Component Composition

UI components are **headless** where possible, separating logic from presentation:

```typescript
// hooks/use-sop-wizard.ts - Wizard State Machine (UI-agnostic)
export function useSOPWizard() {
  const [state, send] = useMachine(wizardMachine);

  return {
    // State
    currentStep: state.context.step,
    selectedSite: state.context.site,
    selectedAsset: state.context.asset,
    selectedTask: state.context.task,
    canProceed: state.can("NEXT"),
    canGoBack: state.can("BACK"),

    // Actions
    selectSite: (site: Site) => send({ type: "SELECT_SITE", site }),
    selectAsset: (asset: Asset) => send({ type: "SELECT_ASSET", asset }),
    selectTask: (task: TaskTemplate) => send({ type: "SELECT_TASK", task }),
    nextStep: () => send({ type: "NEXT" }),
    prevStep: () => send({ type: "BACK" }),
    reset: () => send({ type: "RESET" }),
    generate: () => send({ type: "GENERATE" }),

    // Derived state
    summary: computeSummary(state.context),
    validation: validateSelections(state.context),
  };
}

// components/sop/wizard/wizard-container.tsx - Uses the hook
export function WizardContainer() {
  const wizard = useSOPWizard();

  // Render whatever UI you want using the wizard state/actions
  return (
    <WizardLayout>
      <WizardSteps current={wizard.currentStep} />
      <WizardContent step={wizard.currentStep} wizard={wizard} />
      <WizardNavigation
        canBack={wizard.canGoBack}
        canNext={wizard.canProceed}
        onBack={wizard.prevStep}
        onNext={wizard.nextStep}
      />
    </WizardLayout>
  );
}
```

### Configuration-Driven Features

Feature flags and settings are centralized:

```typescript
// lib/config/features.ts - Feature Configuration
export const FEATURES = {
  // Generation
  enableBatchGeneration: true,
  maxBatchSize: 100,
  defaultPipeline: ["oem_extraction", "regulatory_mapping", "contextualization", "draft_generation", "qa_validation"],

  // Workflows
  autoPublishLowRisk: false, // Set true to skip review for LOW risk
  requireSignatures: true,

  // AI
  aiProvider: "gemini" as const,
  aiModel: "gemini-3-flash-preview",
  embeddingModel: "text-embedding-004",
  confidenceThreshold: 0.8,

  // Output
  enabledOutputFormats: ["full_pdf", "job_aid", "checklist", "mobile"] as const,
  draftWatermark: true,

  // Capacity Planning
  defaultReviewerCapacity: {
    safety_specialist: 8,
    sme: 12,
    ehs_manager: 6,
  },
} as const;

// Access via: import { FEATURES } from "@/lib/config/features"
```

### How to Make Common Changes

| Change | What to Modify |
|--------|----------------|
| **Add new approval stage** | Add stage to `WORKFLOWS` in `lib/workflows/definitions.ts` |
| **Change AI provider** | Implement `AIProvider` interface, update `FEATURES.aiProvider` |
| **Add new output format** | Add renderer in `lib/output/`, register in `OUTPUT_RENDERERS` |
| **Modify wizard steps** | Update state machine in `hooks/use-sop-wizard.ts` |
| **Add new agent** | Implement `SOPAgent` interface, register in `AGENT_REGISTRY` |
| **Change classification rules** | Modify rules in `lib/classification/rules-engine.ts` |
| **Customize review checklist** | Edit checklist arrays in `lib/workflows/checklists.ts` |
| **Swap UI components** | Replace components in `components/`, hooks remain unchanged |
| **Add new SOP section** | Update `SOPContent` type and renderers |

---

## Architecture Overview

### Target Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND (Next.js 16)                         │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│  │ SOP Wizard   │ │ Generation   │ │ Review       │ │ Output       │   │
│  │ (Site→Equip→ │ │ Progress     │ │ Workspace    │ │ Gallery      │   │
│  │ Task→Review) │ │ (Real-time)  │ │ (Side-by-    │ │ (4 formats)  │   │
│  └──────────────┘ │ Agent states)│ │ side + sign) │ └──────────────┘   │
│                   └──────────────┘ └──────────────┘                     │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│  │ Chat         │ │ Batch        │ │ AI Decision  │ │ Admin        │   │
│  │ Assistant    │ │ Operations   │ │ Explorer     │ │ Dashboard    │   │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         CONVEX BACKEND                                  │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                    SOP ORCHESTRATOR (Actions)                   │    │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │    │
│  │  │ OEM     │→│Regulatory│→│ Context │→│ Draft   │→│ QA      │  │    │
│  │  │Extract  │ │ Mapping │ │ Adapt   │ │ Generate│ │ Validate│  │    │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘  │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│  │ Queries      │ │ Mutations    │ │ Actions      │ │ Scheduled    │   │
│  │ - SOPs       │ │ - CRUD ops   │ │ - AI calls   │ │ - Batch jobs │   │
│  │ - Reviews    │ │ - Approvals  │ │ - PDF parse  │ │ - Cleanup    │   │
│  │ - Audit logs │ │ - Status     │ │ - Generation │ │ - Alerts     │   │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘   │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                        DATA STORES                                │  │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐    │  │
│  │  │ Sites   │ │ Assets  │ │ SOPs    │ │ Reviews │ │ Audit   │    │  │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ │ Logs    │    │  │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐            └─────────┘    │  │
│  │  │ Docs    │ │ Regs    │ │ Tasks   │                            │  │
│  │  │(OEM/PDF)│ │(Rules)  │ │Templates│                            │  │
│  │  └─────────┘ └─────────┘ └─────────┘                            │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          EXTERNAL SERVICES                              │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                    │
│  │ Gemini 3     │ │ Convex       │ │ Clerk        │                    │
│  │ Flash        │ │ File Storage │ │ Auth         │                    │
│  │ (AI/LLM)     │ │ (PDFs/Media) │ │ (Identity)   │                    │
│  └──────────────┘ └──────────────┘ └──────────────┘                    │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Phase 0: Foundation Refactoring (Week 1-2)

### Objective
Restructure the codebase and establish the data model foundation for SOP generation.

### 0.1 Data Model Extension

**New Convex Schema (`convex/schema.ts`):**

```typescript
// Sites - Geographic and operational context
sites: defineTable({
  name: v.string(),
  code: v.string(), // e.g., "ATL-001"
  location: v.object({
    address: v.string(),
    city: v.string(),
    state: v.string(),
    country: v.string(),
    coordinates: v.optional(v.object({ lat: v.number(), lng: v.number() })),
  }),
  climateZone: v.string(), // humid_subtropical, arid, etc.
  operationalProfile: v.object({
    throughputTier: v.string(), // high, medium, low
    operatingHours: v.string(), // 24/7, extended, standard
    peakSeasons: v.array(v.string()),
  }),
  jurisdictions: v.array(v.string()), // ["GA", "FEDERAL"]
  status: v.string(), // active, inactive, pending
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_code", ["code"])
  .index("by_state", ["location.state"]),

// Assets - Extended from current inventory_items
assets: defineTable({
  siteId: v.id("sites"),
  name: v.string(),
  assetTag: v.string(),
  equipmentClass: v.string(), // fuel_dispenser, electrical_panel, etc.
  manufacturer: v.string(),
  model: v.string(),
  serialNumber: v.string(),
  installDate: v.string(),
  warrantyExpiry: v.optional(v.string()),
  // Risk and classification
  hazardClass: v.array(v.string()), // flammable, electrical, confined_space
  criticalityTier: v.string(), // critical, essential, standard
  // Operational metrics (existing)
  operatingHours: v.number(),
  maxOperatingHours: v.number(),
  cycles: v.number(),
  maxCycles: v.number(),
  // Condition indicators (existing)
  conditionIndicators: v.object({
    vibrationLevel: v.optional(v.number()),
    temperatureCelsius: v.optional(v.number()),
    flowEfficiency: v.optional(v.number()),
    motorCurrentDraw: v.optional(v.number()),
    leakDetected: v.optional(v.boolean()),
  }),
  status: v.string(),
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_site", ["siteId"])
  .index("by_class", ["equipmentClass"])
  .index("by_asset_tag", ["assetTag"]),

// Task Templates - Standardized maintenance tasks
taskTemplates: defineTable({
  equipmentClass: v.string(),
  name: v.string(),
  description: v.string(),
  category: v.string(), // inspection, maintenance, repair, emergency
  defaultInterval: v.optional(v.string()), // weekly, monthly, quarterly
  safetyTags: v.array(v.string()), // lockout_tagout, confined_space, hot_work
  estimatedDuration: v.optional(v.number()), // minutes
  requiredCertifications: v.array(v.string()),
  isSafetyCritical: v.boolean(),
  createdAt: v.number(),
})
  .index("by_equipment_class", ["equipmentClass"])
  .index("by_safety", ["isSafetyCritical"]),

// Documents - OEM manuals, regulations, internal standards
documents: defineTable({
  type: v.string(), // oem_manual, regulation, internal_standard
  name: v.string(),
  description: v.optional(v.string()),
  // Source metadata
  manufacturer: v.optional(v.string()),
  equipmentClasses: v.array(v.string()),
  jurisdiction: v.optional(v.string()),
  authority: v.optional(v.string()), // OSHA, EPA, state agency
  // Version control
  version: v.string(),
  effectiveDate: v.string(),
  expirationDate: v.optional(v.string()),
  // Storage
  fileId: v.id("_storage"),
  fileName: v.string(),
  fileSize: v.number(),
  mimeType: v.string(),
  // Processing status
  processingStatus: v.string(), // pending, processing, indexed, failed
  chunkCount: v.optional(v.number()),
  lastProcessedAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_type", ["type"])
  .index("by_equipment_class", ["equipmentClasses"])
  .index("by_jurisdiction", ["jurisdiction"]),

// Document Chunks - Vector-indexed content for RAG
documentChunks: defineTable({
  documentId: v.id("documents"),
  chunkIndex: v.number(),
  content: v.string(),
  // Location in source document
  pageStart: v.optional(v.number()),
  pageEnd: v.optional(v.number()),
  sectionTitle: v.optional(v.string()),
  // Semantic metadata
  contentType: v.string(), // procedure, warning, specification, diagram_ref
  keywords: v.array(v.string()),
  // Vector embedding
  embedding: v.optional(v.array(v.float64())),
  createdAt: v.number(),
})
  .index("by_document", ["documentId"])
  .index("by_content_type", ["contentType"]),

// SOPs - The core generated documents
sops: defineTable({
  // Identity
  sopId: v.string(), // SOP-GA-ATL001-FD-INSP-001
  version: v.number(),
  previousVersionId: v.optional(v.id("sops")),
  // Context
  siteId: v.id("sites"),
  assetId: v.id("assets"),
  taskTemplateId: v.id("taskTemplates"),
  // Classification
  riskTier: v.string(), // HIGH, MEDIUM, LOW
  workflowTemplate: v.string(), // safety_critical, standard, expedited
  isSafetyCritical: v.boolean(),
  // Status
  status: v.string(), // draft, safety_review, sme_review, ehs_review, approved, published, archived
  // Content (structured JSON)
  content: v.object({
    title: v.string(),
    purpose: v.string(),
    scope: v.string(),
    prerequisites: v.array(v.object({
      item: v.string(),
      category: v.string(), // certification, tool, ppe, condition
    })),
    ppe: v.array(v.object({
      item: v.string(),
      required: v.boolean(),
      specification: v.optional(v.string()),
    })),
    warnings: v.array(v.object({
      type: v.string(), // danger, warning, caution
      message: v.string(),
      citationId: v.optional(v.string()),
    })),
    steps: v.array(v.object({
      number: v.number(),
      instruction: v.string(),
      notes: v.optional(v.array(v.string())),
      warnings: v.optional(v.array(v.string())),
      checkpoints: v.optional(v.array(v.string())),
      citationIds: v.array(v.string()),
      isSafetyCheckpoint: v.boolean(),
    })),
    emergencyProcedures: v.array(v.object({
      condition: v.string(),
      action: v.string(),
    })),
    references: v.array(v.object({
      id: v.string(),
      type: v.string(), // oem, regulation, internal
      source: v.string(),
      section: v.string(),
      page: v.optional(v.number()),
    })),
    revisionHistory: v.array(v.object({
      version: v.number(),
      date: v.string(),
      author: v.string(),
      changes: v.string(),
    })),
  }),
  // Metadata
  generatedAt: v.number(),
  generatedBy: v.string(), // user ID
  approvedAt: v.optional(v.number()),
  publishedAt: v.optional(v.number()),
  nextReviewDate: v.optional(v.string()),
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_sop_id", ["sopId"])
  .index("by_status", ["status"])
  .index("by_site", ["siteId"])
  .index("by_asset", ["assetId"])
  .index("by_risk_tier", ["riskTier"]),

// Reviews - Approval workflow tracking
reviews: defineTable({
  sopId: v.id("sops"),
  sopVersion: v.number(),
  // Review stage
  stage: v.string(), // safety_review, sme_review, ehs_review
  reviewerRole: v.string(),
  reviewerId: v.string(),
  reviewerName: v.string(),
  // Decision
  decision: v.optional(v.string()), // approved, approved_with_edits, major_revision, rejected
  // Detailed feedback
  checklist: v.optional(v.array(v.object({
    item: v.string(),
    passed: v.boolean(),
    comment: v.optional(v.string()),
  }))),
  comments: v.optional(v.string()),
  stepFeedback: v.optional(v.array(v.object({
    stepNumber: v.number(),
    issue: v.string(),
    suggestion: v.optional(v.string()),
  }))),
  // Signature
  signature: v.optional(v.object({
    signedAt: v.number(),
    documentHash: v.string(),
    ipAddress: v.optional(v.string()),
  })),
  // Timing
  assignedAt: v.number(),
  dueAt: v.optional(v.number()),
  completedAt: v.optional(v.number()),
  createdAt: v.number(),
})
  .index("by_sop", ["sopId"])
  .index("by_reviewer", ["reviewerId"])
  .index("by_status", ["decision"])
  .index("by_stage", ["stage"]),

// AI Decision Log - Full audit trail of AI decisions
aiDecisionLogs: defineTable({
  sopId: v.id("sops"),
  // Agent context
  agentName: v.string(), // oem_extraction, regulatory_mapping, contextualization, draft_generation, qa_validation
  agentVersion: v.string(),
  // Decision details
  decisionType: v.string(), // classification, safety_enhancement, step_generation, warning_addition, citation_match
  decision: v.string(),
  rationale: v.string(),
  confidence: v.number(), // 0.0 - 1.0
  // Evidence
  evidenceIds: v.array(v.string()), // references to document chunks or citations
  evidenceSummary: v.string(),
  // Flags
  requiresHumanValidation: v.boolean(),
  validationReason: v.optional(v.string()),
  // Model metadata
  modelId: v.string(),
  promptVersion: v.string(),
  inputTokens: v.optional(v.number()),
  outputTokens: v.optional(v.number()),
  latencyMs: v.optional(v.number()),
  createdAt: v.number(),
})
  .index("by_sop", ["sopId"])
  .index("by_agent", ["agentName"])
  .index("by_requires_validation", ["requiresHumanValidation"]),

// Generation Jobs - Batch processing queue
generationJobs: defineTable({
  // Job identity
  batchId: v.optional(v.string()),
  // Scope
  siteIds: v.array(v.id("sites")),
  equipmentClasses: v.array(v.string()),
  taskTypes: v.array(v.string()),
  // Status
  status: v.string(), // queued, running, completed, failed, cancelled
  progress: v.object({
    total: v.number(),
    completed: v.number(),
    failed: v.number(),
    inProgress: v.number(),
  }),
  // Results
  generatedSopIds: v.array(v.id("sops")),
  errors: v.array(v.object({
    assetId: v.optional(v.string()),
    error: v.string(),
    timestamp: v.number(),
  })),
  // Timing
  scheduledAt: v.optional(v.number()),
  startedAt: v.optional(v.number()),
  completedAt: v.optional(v.number()),
  // Capacity planning
  estimatedReviewHours: v.optional(v.number()),
  projectedCompletionDate: v.optional(v.string()),
  createdBy: v.string(),
  createdAt: v.number(),
})
  .index("by_status", ["status"])
  .index("by_batch", ["batchId"]),

// Audit Trail - Immutable system events
auditTrail: defineTable({
  // Event identity
  eventType: v.string(), // sop_created, sop_approved, review_submitted, status_changed, etc.
  // Context
  resourceType: v.string(), // sop, review, document, user
  resourceId: v.string(),
  // Actor
  actorId: v.string(),
  actorRole: v.string(),
  // Details
  action: v.string(),
  previousState: v.optional(v.any()),
  newState: v.optional(v.any()),
  metadata: v.optional(v.any()),
  // Timestamp
  timestamp: v.number(),
})
  .index("by_resource", ["resourceType", "resourceId"])
  .index("by_actor", ["actorId"])
  .index("by_timestamp", ["timestamp"]),
```

### 0.2 Project Structure Refactoring

**New Directory Structure:**

```
bp_sop_app/
├── app/
│   ├── (auth)/                    # Auth routes group
│   │   ├── sign-in/
│   │   └── sign-up/
│   ├── (dashboard)/               # Protected routes group
│   │   ├── layout.tsx             # Dashboard layout with sidebar
│   │   ├── page.tsx               # Dashboard home
│   │   ├── sites/                 # Site management
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── assets/                # Asset catalog (renamed from asset-catalog)
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── sops/                  # SOP management
│   │   │   ├── page.tsx           # SOP list/search
│   │   │   ├── generate/          # SOP generation wizard
│   │   │   │   └── page.tsx
│   │   │   └── [id]/
│   │   │       ├── page.tsx       # SOP detail/edit
│   │   │       └── review/page.tsx # Review workspace
│   │   ├── documents/             # Document management (renamed)
│   │   │   ├── page.tsx
│   │   │   └── upload/page.tsx
│   │   ├── batch/                 # Batch operations
│   │   │   └── page.tsx
│   │   ├── reports/               # Analytics & reports
│   │   │   └── page.tsx
│   │   └── settings/              # User & admin settings
│   │       └── page.tsx
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Landing/redirect
├── components/
│   ├── ui/                        # shadcn/ui base components
│   ├── layout/                    # Layout components
│   ├── sop/                       # SOP-specific components
│   │   ├── wizard/                # Generation wizard components
│   │   │   ├── site-selector.tsx
│   │   │   ├── equipment-selector.tsx
│   │   │   ├── task-selector.tsx
│   │   │   └── review-summary.tsx
│   │   ├── generation/            # Generation progress components
│   │   │   ├── agent-progress.tsx
│   │   │   └── generation-view.tsx
│   │   ├── review/                # Review workflow components
│   │   │   ├── review-checklist.tsx
│   │   │   ├── side-by-side.tsx
│   │   │   └── signature-block.tsx
│   │   ├── output/                # Output rendering
│   │   │   ├── sop-pdf.tsx
│   │   │   ├── job-aid.tsx
│   │   │   └── checklist.tsx
│   │   └── ai-decisions/          # AI transparency
│   │       └── decision-log.tsx
│   ├── chat/                      # Chat assistant components
│   ├── documents/                 # Document management components
│   └── common/                    # Shared components
├── convex/
│   ├── schema.ts                  # Data schema (extended)
│   ├── sites.ts                   # Site operations
│   ├── assets.ts                  # Asset operations (renamed from inventoryItems)
│   ├── taskTemplates.ts           # Task template operations
│   ├── documents.ts               # Document operations
│   ├── sops.ts                    # SOP operations
│   ├── reviews.ts                 # Review workflow operations
│   ├── generation/                # Generation pipeline
│   │   ├── orchestrator.ts        # Main orchestration action
│   │   ├── agents/                # Agent implementations
│   │   │   ├── oemExtraction.ts
│   │   │   ├── regulatoryMapping.ts
│   │   │   ├── contextualization.ts
│   │   │   ├── draftGeneration.ts
│   │   │   └── qaValidation.ts
│   │   └── classification.ts      # Safety classification
│   ├── batch.ts                   # Batch processing
│   ├── audit.ts                   # Audit logging
│   └── _generated/                # Convex generated files
├── lib/
│   ├── ai/                        # AI utilities
│   │   ├── gemini.ts              # Gemini client (refactored)
│   │   ├── prompts/               # Prompt templates
│   │   │   ├── oem-extraction.ts
│   │   │   ├── regulatory.ts
│   │   │   ├── contextualization.ts
│   │   │   ├── generation.ts
│   │   │   └── qa.ts
│   │   └── embeddings.ts          # Vector embedding utilities
│   ├── documents/                 # Document processing
│   │   ├── pdf-parser.ts
│   │   └── chunker.ts
│   ├── output/                    # Output generation
│   │   ├── pdf-renderer.ts
│   │   └── templates/
│   ├── classification/            # Safety classification rules
│   │   └── rules-engine.ts
│   ├── types/                     # TypeScript types
│   ├── utils/                     # General utilities
│   └── config.ts                  # App configuration
├── hooks/                         # Custom React hooks
│   ├── use-sop-generation.ts
│   ├── use-review-workflow.ts
│   └── use-chat.ts
└── documentation/                 # Project documentation
```

### 0.3 Migration Tasks

1. **Rename `inventory_items` → `assets`** with migration script
2. **Add site relationship** to existing assets
3. **Create seed data** for sites, task templates, and sample documents
4. **Update existing components** to use new data model
5. **Set up Convex file storage** for document uploads

### 0.4 Deliverables

- [ ] Extended Convex schema deployed
- [ ] Project restructured with new directory layout
- [ ] Data migration completed
- [ ] Seed data loaded (3 sites, 10+ assets, 20+ task templates)
- [ ] Existing asset catalog working with new schema

---

## Phase 1: Document Ingestion & RAG (Week 3-4)

### Objective
Build the knowledge retrieval foundation for SOP generation.

### 1.1 Document Upload Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Upload    │────▶│   Store     │────▶│   Process   │────▶│   Index     │
│   UI        │     │   (Convex)  │     │   (Parse)   │     │   (Vector)  │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
                           │                   │                   │
                           ▼                   ▼                   ▼
                    documents table     documentChunks      Embeddings
                                        with metadata       (Gemini)
```

### 1.2 PDF Processing Pipeline

**Implementation Approach:**

```typescript
// convex/documents.ts - Document ingestion action
export const ingestDocument = action({
  args: {
    documentId: v.id("documents"),
  },
  handler: async (ctx, args) => {
    // 1. Fetch document from storage
    const doc = await ctx.runQuery(internal.documents.get, { id: args.documentId });
    const fileUrl = await ctx.storage.getUrl(doc.fileId);

    // 2. Parse PDF to text with page boundaries
    const parsedContent = await parsePDF(fileUrl);

    // 3. Chunk content semantically (heading-aware)
    const chunks = chunkDocument(parsedContent, {
      maxChunkSize: 1000,
      overlap: 100,
      respectHeadings: true,
    });

    // 4. Generate embeddings via Gemini
    const embeddings = await generateEmbeddings(chunks.map(c => c.content));

    // 5. Store chunks with embeddings
    for (let i = 0; i < chunks.length; i++) {
      await ctx.runMutation(internal.documentChunks.create, {
        documentId: args.documentId,
        chunkIndex: i,
        content: chunks[i].content,
        pageStart: chunks[i].pageStart,
        pageEnd: chunks[i].pageEnd,
        sectionTitle: chunks[i].sectionTitle,
        contentType: classifyChunkType(chunks[i].content),
        keywords: extractKeywords(chunks[i].content),
        embedding: embeddings[i],
      });
    }

    // 6. Update document status
    await ctx.runMutation(internal.documents.updateStatus, {
      id: args.documentId,
      status: "indexed",
      chunkCount: chunks.length,
    });
  },
});
```

### 1.3 Retrieval System

**Vector Search Implementation:**

```typescript
// convex/documents.ts - RAG retrieval
export const searchRelevantContent = action({
  args: {
    query: v.string(),
    documentTypes: v.array(v.string()),
    equipmentClasses: v.optional(v.array(v.string())),
    jurisdictions: v.optional(v.array(v.string())),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // 1. Generate query embedding
    const queryEmbedding = await generateEmbedding(args.query);

    // 2. Get candidate documents matching filters
    const documents = await ctx.runQuery(internal.documents.listByFilters, {
      types: args.documentTypes,
      equipmentClasses: args.equipmentClasses,
      jurisdictions: args.jurisdictions,
    });

    // 3. Get all chunks for candidate documents
    const documentIds = documents.map(d => d._id);
    const chunks = await ctx.runQuery(internal.documentChunks.listByDocuments, {
      documentIds,
    });

    // 4. Compute similarity scores
    const scored = chunks.map(chunk => ({
      ...chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }));

    // 5. Return top results with citations
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, args.limit || 10)
      .map(chunk => ({
        content: chunk.content,
        citation: {
          documentId: chunk.documentId,
          page: chunk.pageStart,
          section: chunk.sectionTitle,
        },
        score: chunk.score,
      }));
  },
});
```

### 1.4 Document Types Support

| Document Type | Processing Notes |
|--------------|------------------|
| OEM Manual PDF | Page-aware chunking, extract procedures/warnings |
| Regulation PDF | Section/rule-aware chunking, jurisdiction tagging |
| Internal Standard | Template-aligned chunking, version tracking |

### 1.5 Deliverables

- [ ] Document upload UI (drag-drop, metadata entry)
- [ ] PDF parsing service (text extraction, page mapping)
- [ ] Semantic chunking with heading detection
- [ ] Gemini embeddings generation
- [ ] Vector similarity search
- [ ] Citation tracking (document → page → section)

---

## Phase 2: SOP Generation Pipeline (Week 5-7)

### Objective
Implement the multi-agent SOP generation workflow.

### 2.1 Generation Orchestrator

```typescript
// convex/generation/orchestrator.ts
export const generateSOP = action({
  args: {
    siteId: v.id("sites"),
    assetId: v.id("assets"),
    taskTemplateId: v.id("taskTemplates"),
    requestedBy: v.string(),
  },
  handler: async (ctx, args) => {
    const startTime = Date.now();

    // 1. ASSEMBLE INPUTS
    const site = await ctx.runQuery(api.sites.get, { id: args.siteId });
    const asset = await ctx.runQuery(api.assets.get, { id: args.assetId });
    const task = await ctx.runQuery(api.taskTemplates.get, { id: args.taskTemplateId });

    // 2. SAFETY CLASSIFICATION
    const classification = await ctx.runAction(internal.generation.classify, {
      asset,
      task,
      site,
    });

    await logDecision(ctx, {
      agentName: "safety_classification",
      decisionType: "classification",
      decision: classification.riskTier,
      rationale: classification.rationale,
      confidence: classification.confidence,
    });

    // 3. CREATE DRAFT SOP RECORD
    const sopId = generateSopId(site, asset, task);
    const sop = await ctx.runMutation(api.sops.create, {
      sopId,
      siteId: args.siteId,
      assetId: args.assetId,
      taskTemplateId: args.taskTemplateId,
      riskTier: classification.riskTier,
      workflowTemplate: classification.workflowTemplate,
      isSafetyCritical: classification.riskTier === "HIGH",
      status: "draft",
      requestedBy: args.requestedBy,
    });

    // 4. AGENT PIPELINE
    try {
      // Agent 1: OEM Extraction
      await updateProgress(ctx, sop._id, "oem_extraction", "running");
      const oemResults = await ctx.runAction(internal.generation.agents.oemExtraction, {
        sopId: sop._id,
        asset,
        task,
      });
      await updateProgress(ctx, sop._id, "oem_extraction", "complete");

      // Agent 2: Regulatory Mapping
      await updateProgress(ctx, sop._id, "regulatory_mapping", "running");
      const regResults = await ctx.runAction(internal.generation.agents.regulatoryMapping, {
        sopId: sop._id,
        task,
        jurisdictions: site.jurisdictions,
        hazardClasses: asset.hazardClass,
      });
      await updateProgress(ctx, sop._id, "regulatory_mapping", "complete");

      // Agent 3: Contextualization
      await updateProgress(ctx, sop._id, "contextualization", "running");
      const contextResults = await ctx.runAction(internal.generation.agents.contextualization, {
        sopId: sop._id,
        site,
        asset,
        oemResults,
        regResults,
      });
      await updateProgress(ctx, sop._id, "contextualization", "complete");

      // Agent 4: Draft Generation
      await updateProgress(ctx, sop._id, "draft_generation", "running");
      const draftContent = await ctx.runAction(internal.generation.agents.draftGeneration, {
        sopId: sop._id,
        site,
        asset,
        task,
        oemResults,
        regResults,
        contextResults,
        classification,
      });
      await updateProgress(ctx, sop._id, "draft_generation", "complete");

      // Agent 5: QA Validation
      await updateProgress(ctx, sop._id, "qa_validation", "running");
      const qaResults = await ctx.runAction(internal.generation.agents.qaValidation, {
        sopId: sop._id,
        content: draftContent,
        classification,
      });
      await updateProgress(ctx, sop._id, "qa_validation", "complete");

      // 5. FINALIZE SOP
      await ctx.runMutation(api.sops.updateContent, {
        id: sop._id,
        content: draftContent,
        qaResults,
      });

      // 6. CREATE REVIEW TASKS (if safety-critical)
      if (classification.riskTier === "HIGH") {
        await ctx.runMutation(api.reviews.createWorkflow, {
          sopId: sop._id,
          workflowTemplate: "safety_critical", // Safety → SME → EHS
        });
        await ctx.runMutation(api.sops.updateStatus, {
          id: sop._id,
          status: "safety_review",
        });
      }

      // 7. LOG COMPLETION
      await ctx.runMutation(api.audit.log, {
        eventType: "sop_generated",
        resourceType: "sop",
        resourceId: sop._id,
        actorId: args.requestedBy,
        action: "Generated SOP via AI pipeline",
        metadata: {
          duration: Date.now() - startTime,
          riskTier: classification.riskTier,
          agentCount: 5,
        },
      });

      return { sopId: sop._id, status: "success" };

    } catch (error) {
      await ctx.runMutation(api.sops.updateStatus, {
        id: sop._id,
        status: "generation_failed",
        error: error.message,
      });
      throw error;
    }
  },
});
```

### 2.2 Agent Implementations

**Agent 1: OEM Extraction**

```typescript
// convex/generation/agents/oemExtraction.ts
export const oemExtraction = action({
  args: {
    sopId: v.id("sops"),
    asset: v.any(),
    task: v.any(),
  },
  handler: async (ctx, args) => {
    // 1. Retrieve relevant OEM content
    const oemContent = await ctx.runAction(api.documents.searchRelevantContent, {
      query: `${args.task.name} procedure ${args.asset.manufacturer} ${args.asset.model}`,
      documentTypes: ["oem_manual"],
      equipmentClasses: [args.asset.equipmentClass],
      limit: 15,
    });

    // 2. Extract structured procedure using Gemini
    const prompt = buildOEMExtractionPrompt(args.task, args.asset, oemContent);
    const result = await callGemini(prompt, {
      responseSchema: OEMExtractionSchema,
    });

    // 3. Log decisions
    for (const step of result.steps) {
      await ctx.runMutation(internal.aiDecisionLogs.create, {
        sopId: args.sopId,
        agentName: "oem_extraction",
        decisionType: "step_extraction",
        decision: step.instruction,
        rationale: `Extracted from OEM manual`,
        confidence: step.confidence,
        evidenceIds: step.citationIds,
        requiresHumanValidation: step.confidence < 0.8,
      });
    }

    return result;
  },
});
```

**Agent 2: Regulatory Mapping**

```typescript
// convex/generation/agents/regulatoryMapping.ts
export const regulatoryMapping = action({
  args: {
    sopId: v.id("sops"),
    task: v.any(),
    jurisdictions: v.array(v.string()),
    hazardClasses: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    // 1. Retrieve applicable regulations
    const regulations = await ctx.runAction(api.documents.searchRelevantContent, {
      query: `${args.task.name} requirements ${args.hazardClasses.join(" ")}`,
      documentTypes: ["regulation"],
      jurisdictions: args.jurisdictions,
      limit: 20,
    });

    // 2. Analyze compliance requirements
    const prompt = buildRegulatoryPrompt(args.task, args.hazardClasses, regulations);
    const result = await callGemini(prompt, {
      responseSchema: RegulatoryMappingSchema,
    });

    // 3. Detect conflicts between jurisdictions
    if (result.conflicts.length > 0) {
      await ctx.runMutation(internal.aiDecisionLogs.create, {
        sopId: args.sopId,
        agentName: "regulatory_mapping",
        decisionType: "conflict_resolution",
        decision: result.conflictResolution,
        rationale: `Federal vs state conflict detected: ${result.conflicts.map(c => c.description).join("; ")}`,
        confidence: result.resolutionConfidence,
        requiresHumanValidation: true,
        validationReason: "Regulatory conflict requires human review",
      });
    }

    return result;
  },
});
```

**Agent 5: QA Validation**

```typescript
// convex/generation/agents/qaValidation.ts
const QA_CHECKS = [
  { id: "title_present", name: "Title present", category: "structure" },
  { id: "purpose_defined", name: "Purpose defined", category: "structure" },
  { id: "scope_defined", name: "Scope defined", category: "structure" },
  { id: "prerequisites_listed", name: "Prerequisites listed", category: "structure" },
  { id: "ppe_specified", name: "PPE requirements specified", category: "safety" },
  { id: "warnings_cited", name: "Warnings have citations", category: "citations" },
  { id: "steps_numbered", name: "Steps properly numbered", category: "structure" },
  { id: "steps_cited", name: "Critical steps have citations", category: "citations" },
  { id: "emergency_procedures", name: "Emergency procedures included", category: "safety" },
  { id: "no_unsafe_shortcuts", name: "No unsafe shortcuts detected", category: "safety" },
  { id: "lockout_if_required", name: "LOTO included if applicable", category: "safety" },
  { id: "escalation_path", name: "Escalation path defined", category: "safety" },
  { id: "references_complete", name: "All references valid", category: "citations" },
  // ... additional checks up to 47 per BRD example
];

export const qaValidation = action({
  args: {
    sopId: v.id("sops"),
    content: v.any(),
    classification: v.any(),
  },
  handler: async (ctx, args) => {
    const results = [];

    // Run deterministic structural checks
    for (const check of QA_CHECKS) {
      const passed = runCheck(check.id, args.content, args.classification);
      results.push({
        checkId: check.id,
        name: check.name,
        category: check.category,
        passed,
        message: passed ? null : getFailureMessage(check.id),
      });
    }

    // Run AI-powered content quality checks
    const aiChecks = await callGemini(buildQAPrompt(args.content), {
      responseSchema: AIQAResultsSchema,
    });

    // Log QA decision
    const passedCount = results.filter(r => r.passed).length;
    await ctx.runMutation(internal.aiDecisionLogs.create, {
      sopId: args.sopId,
      agentName: "qa_validation",
      decisionType: "qa_summary",
      decision: `${passedCount}/${results.length} checks passed`,
      rationale: results.filter(r => !r.passed).map(r => r.message).join("; "),
      confidence: passedCount / results.length,
      requiresHumanValidation: passedCount < results.length,
    });

    // Block if critical checks fail
    const criticalFailures = results.filter(r =>
      !r.passed && ["safety", "citations"].includes(r.category)
    );

    return {
      checkResults: results,
      passedCount,
      totalCount: results.length,
      criticalFailures,
      canPublish: criticalFailures.length === 0,
      aiSuggestions: aiChecks.suggestions,
    };
  },
});
```

### 2.3 Safety Classification Engine

```typescript
// lib/classification/rules-engine.ts

interface ClassificationRule {
  id: string;
  condition: (asset: Asset, task: TaskTemplate, site: Site) => boolean;
  resultIfTrue: {
    riskTier?: "HIGH" | "MEDIUM" | "LOW";
    tags?: string[];
    rationale: string;
  };
  priority: number; // Lower = higher priority
}

const CLASSIFICATION_RULES: ClassificationRule[] = [
  // Equipment-based rules
  {
    id: "fuel_dispenser",
    condition: (asset) => asset.equipmentClass === "fuel_dispenser",
    resultIfTrue: { riskTier: "HIGH", tags: ["flammable"], rationale: "Fuel dispensers handle flammable liquids" },
    priority: 1,
  },
  {
    id: "electrical_high_voltage",
    condition: (asset) => asset.hazardClass.includes("high_voltage"),
    resultIfTrue: { riskTier: "HIGH", tags: ["electrical"], rationale: "High voltage electrical hazard" },
    priority: 1,
  },
  {
    id: "confined_space",
    condition: (_, task) => task.safetyTags.includes("confined_space"),
    resultIfTrue: { riskTier: "HIGH", tags: ["confined_space"], rationale: "Confined space entry required" },
    priority: 1,
  },
  // Task-based rules
  {
    id: "lockout_tagout_required",
    condition: (_, task) => task.safetyTags.includes("lockout_tagout"),
    resultIfTrue: { riskTier: "HIGH", rationale: "LOTO procedure required" },
    priority: 2,
  },
  {
    id: "hot_work",
    condition: (_, task) => task.safetyTags.includes("hot_work"),
    resultIfTrue: { riskTier: "HIGH", rationale: "Hot work permit required" },
    priority: 2,
  },
  // Regulatory triggers
  {
    id: "osha_critical_regulation",
    condition: (asset, task, site) =>
      site.jurisdictions.some(j => CRITICAL_OSHA_STATES.includes(j)) &&
      asset.hazardClass.some(h => OSHA_CRITICAL_HAZARDS.includes(h)),
    resultIfTrue: { riskTier: "HIGH", rationale: "OSHA critical regulation applies" },
    priority: 3,
  },
  // Default
  {
    id: "default_medium",
    condition: (asset) => asset.criticalityTier === "critical",
    resultIfTrue: { riskTier: "MEDIUM", rationale: "Critical asset but no specific high-risk indicators" },
    priority: 100,
  },
  {
    id: "default_low",
    condition: () => true,
    resultIfTrue: { riskTier: "LOW", rationale: "No specific risk indicators identified" },
    priority: 999,
  },
];

export function classifySafetyRisk(
  asset: Asset,
  task: TaskTemplate,
  site: Site
): ClassificationResult {
  const matchedRules = CLASSIFICATION_RULES
    .filter(rule => rule.condition(asset, task, site))
    .sort((a, b) => a.priority - b.priority);

  const primaryRule = matchedRules[0];
  const allTags = matchedRules.flatMap(r => r.resultIfTrue.tags || []);

  const riskTier = primaryRule.resultIfTrue.riskTier || "LOW";

  return {
    riskTier,
    workflowTemplate: riskTier === "HIGH" ? "safety_critical" :
                      riskTier === "MEDIUM" ? "standard" : "expedited",
    tags: [...new Set(allTags)],
    rationale: matchedRules.map(r => r.resultIfTrue.rationale).join("; "),
    confidence: 1.0, // Rule-based = deterministic
    matchedRuleIds: matchedRules.map(r => r.id),
  };
}
```

### 2.4 Real-Time Progress UI

**Component: Generation Progress View**

```tsx
// components/sop/generation/generation-view.tsx
"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

const AGENTS = [
  { id: "oem_extraction", name: "OEM Extraction", description: "Extracting procedures from manufacturer manuals" },
  { id: "regulatory_mapping", name: "Regulatory Mapping", description: "Identifying applicable regulations" },
  { id: "contextualization", name: "Contextualization", description: "Adapting to site conditions" },
  { id: "draft_generation", name: "Draft Generation", description: "Generating SOP content" },
  { id: "qa_validation", name: "QA Validation", description: "Running quality checks" },
];

export function GenerationView({ sopId }: { sopId: string }) {
  const progress = useQuery(api.sops.getGenerationProgress, { sopId });
  const decisions = useQuery(api.aiDecisionLogs.listBySop, { sopId, limit: 10 });

  return (
    <div className="space-y-6">
      {/* Agent Pipeline Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Generation Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {AGENTS.map((agent, index) => {
              const status = progress?.agentStates?.[agent.id] || "pending";
              return (
                <AgentStep
                  key={agent.id}
                  agent={agent}
                  status={status}
                  index={index + 1}
                  isActive={status === "running"}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Live Decision Feed */}
      <Card>
        <CardHeader>
          <CardTitle>AI Decisions</CardTitle>
          <CardDescription>Real-time decisions made during generation</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {decisions?.map((decision) => (
              <DecisionItem key={decision._id} decision={decision} />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AgentStep({ agent, status, index, isActive }) {
  return (
    <div className={cn(
      "flex items-center gap-4 p-3 rounded-lg",
      isActive && "bg-primary/5 border border-primary/20",
      status === "complete" && "opacity-75"
    )}>
      <div className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
        status === "complete" && "bg-green-100 text-green-700",
        status === "running" && "bg-blue-100 text-blue-700 animate-pulse",
        status === "pending" && "bg-muted text-muted-foreground"
      )}>
        {status === "complete" ? <Check className="w-4 h-4" /> : index}
      </div>
      <div className="flex-1">
        <div className="font-medium">{agent.name}</div>
        <div className="text-sm text-muted-foreground">{agent.description}</div>
      </div>
      {status === "running" && <Loader2 className="w-5 h-5 animate-spin text-primary" />}
      {status === "complete" && progress?.agentTimings?.[agent.id] && (
        <Badge variant="secondary">{progress.agentTimings[agent.id]}ms</Badge>
      )}
    </div>
  );
}
```

### 2.5 Deliverables

- [ ] SOP generation orchestrator (Convex action)
- [ ] 5 agent implementations with Gemini integration
- [ ] Safety classification rules engine
- [ ] Real-time progress streaming via Convex subscriptions
- [ ] AI decision logging
- [ ] Error handling and retry logic

---

## Phase 3: Review Workflow & Governance (Week 8-9)

### Objective
Implement the multi-stage approval workflow with hard publish gating.

### 3.1 Workflow State Machine

```
                    ┌─────────────────────────────────────────────────┐
                    │                   WORKFLOW                       │
                    └─────────────────────────────────────────────────┘

     ┌──────────┐        ┌──────────┐        ┌──────────┐        ┌──────────┐
     │  DRAFT   │───────▶│  SAFETY  │───────▶│   SME    │───────▶│   EHS    │
     │          │        │  REVIEW  │        │  REVIEW  │        │  REVIEW  │
     └──────────┘        └──────────┘        └──────────┘        └──────────┘
           │                   │                   │                   │
           │                   │                   │                   │
           ▼                   ▼                   ▼                   ▼
     ┌──────────┐        ┌──────────┐        ┌──────────┐        ┌──────────┐
     │  (auto   │        │ Rejected │        │ Rejected │        │ APPROVED │
     │  if LOW) │        │ or Major │        │ or Major │        │          │
     └──────────┘        │ Revision │        │ Revision │        └──────────┘
           │             └──────────┘        └──────────┘              │
           │                   │                   │                   │
           │                   └───────────────────┴───────────────────┤
           │                                                           │
           ▼                                                           ▼
     ┌──────────┐                                                 ┌──────────┐
     │PUBLISHED │◀────────────────────────────────────────────────│PUBLISHED │
     │(LOW risk)│                                                 │(approved)│
     └──────────┘                                                 └──────────┘
```

### 3.2 Review Workspace UI

**Key Features:**
- Side-by-side comparison: AI-generated step vs OEM source
- Citation verification: Click-through to source documents
- Checklist-based review with comments
- Step-level feedback and suggestions
- Digital signature capture

```tsx
// components/sop/review/review-workspace.tsx
export function ReviewWorkspace({ sopId, reviewId }: Props) {
  const sop = useQuery(api.sops.get, { id: sopId });
  const review = useQuery(api.reviews.get, { id: reviewId });
  const citations = useQuery(api.sops.getCitations, { sopId });

  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [checklist, setChecklist] = useState<ChecklistState>({});
  const [decision, setDecision] = useState<ReviewDecision | null>(null);

  const submitReview = useMutation(api.reviews.submit);

  return (
    <div className="grid grid-cols-12 gap-6 h-[calc(100vh-200px)]">
      {/* Left: SOP Content */}
      <div className="col-span-5 overflow-auto">
        <SOPContentViewer
          content={sop.content}
          selectedStep={selectedStep}
          onStepSelect={setSelectedStep}
          highlightSafetySteps
        />
      </div>

      {/* Center: Citation Comparison */}
      <div className="col-span-4 overflow-auto border-x">
        {selectedStep !== null ? (
          <CitationComparison
            step={sop.content.steps[selectedStep]}
            citations={citations.filter(c =>
              sop.content.steps[selectedStep].citationIds.includes(c.id)
            )}
          />
        ) : (
          <div className="p-6 text-center text-muted-foreground">
            Select a step to view source citations
          </div>
        )}
      </div>

      {/* Right: Review Panel */}
      <div className="col-span-3 overflow-auto">
        <ReviewPanel
          review={review}
          checklist={REVIEW_CHECKLIST[review.stage]}
          checklistState={checklist}
          onChecklistChange={setChecklist}
          onDecisionSelect={setDecision}
        />

        {decision && (
          <SignatureBlock
            reviewerName={review.reviewerName}
            reviewerRole={review.reviewerRole}
            onSign={async (signature) => {
              await submitReview({
                reviewId,
                decision,
                checklist,
                signature,
              });
            }}
          />
        )}
      </div>
    </div>
  );
}
```

### 3.3 Hard Publish Gating

```typescript
// convex/sops.ts - Publish mutation with strict gating
export const publish = mutation({
  args: {
    sopId: v.id("sops"),
    publishedBy: v.string(),
  },
  handler: async (ctx, args) => {
    const sop = await ctx.db.get(args.sopId);

    // HARD GATE: Cannot publish safety-critical without full approval chain
    if (sop.isSafetyCritical) {
      const reviews = await ctx.db
        .query("reviews")
        .withIndex("by_sop", (q) => q.eq("sopId", args.sopId))
        .collect();

      const requiredStages = ["safety_review", "sme_review", "ehs_review"];
      const completedApprovals = reviews.filter(r =>
        r.decision === "approved" || r.decision === "approved_with_edits"
      );

      const missingApprovals = requiredStages.filter(stage =>
        !completedApprovals.some(r => r.stage === stage)
      );

      if (missingApprovals.length > 0) {
        throw new ConvexError({
          code: "PUBLISH_BLOCKED",
          message: `Cannot publish safety-critical SOP. Missing approvals: ${missingApprovals.join(", ")}`,
          missingApprovals,
        });
      }

      // Verify all signatures are present
      const unsignedReviews = completedApprovals.filter(r => !r.signature);
      if (unsignedReviews.length > 0) {
        throw new ConvexError({
          code: "SIGNATURE_REQUIRED",
          message: "All reviewers must sign before publishing",
          unsignedReviews: unsignedReviews.map(r => r.stage),
        });
      }
    }

    // Update status
    await ctx.db.patch(args.sopId, {
      status: "published",
      publishedAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Create audit entry
    await ctx.db.insert("auditTrail", {
      eventType: "sop_published",
      resourceType: "sop",
      resourceId: args.sopId,
      actorId: args.publishedBy,
      actorRole: "publisher",
      action: "Published SOP",
      newState: { status: "published" },
      previousState: { status: sop.status },
      timestamp: Date.now(),
    });

    return { success: true };
  },
});
```

### 3.4 E-Signature Implementation

```typescript
// convex/reviews.ts - Signature capture
export const submitWithSignature = mutation({
  args: {
    reviewId: v.id("reviews"),
    decision: v.string(),
    checklist: v.array(v.object({
      item: v.string(),
      passed: v.boolean(),
      comment: v.optional(v.string()),
    })),
    comments: v.optional(v.string()),
    stepFeedback: v.optional(v.array(v.object({
      stepNumber: v.number(),
      issue: v.string(),
      suggestion: v.optional(v.string()),
    }))),
  },
  handler: async (ctx, args) => {
    const review = await ctx.db.get(args.reviewId);
    const sop = await ctx.db.get(review.sopId);

    // Generate document hash for signature
    const documentHash = await generateHash(JSON.stringify({
      sopId: sop.sopId,
      sopVersion: sop.version,
      content: sop.content,
    }));

    // Update review with decision and signature
    await ctx.db.patch(args.reviewId, {
      decision: args.decision,
      checklist: args.checklist,
      comments: args.comments,
      stepFeedback: args.stepFeedback,
      signature: {
        signedAt: Date.now(),
        documentHash,
        // In production: capture additional identity verification
      },
      completedAt: Date.now(),
    });

    // Progress workflow based on decision
    if (args.decision === "approved" || args.decision === "approved_with_edits") {
      await advanceWorkflow(ctx, review.sopId, review.stage);
    } else if (args.decision === "major_revision") {
      await returnToDraft(ctx, review.sopId, args.stepFeedback);
    } else if (args.decision === "rejected") {
      await rejectSOP(ctx, review.sopId, args.comments);
    }

    // Audit log
    await ctx.db.insert("auditTrail", {
      eventType: "review_submitted",
      resourceType: "review",
      resourceId: args.reviewId,
      actorId: review.reviewerId,
      actorRole: review.reviewerRole,
      action: `Submitted ${review.stage} review: ${args.decision}`,
      metadata: { decision: args.decision },
      timestamp: Date.now(),
    });
  },
});
```

### 3.5 Deliverables

- [ ] Workflow state machine with status transitions
- [ ] Review workspace UI with side-by-side comparison
- [ ] Citation verification with document linking
- [ ] Role-based review checklists
- [ ] E-signature capture and verification
- [ ] Hard publish gating logic
- [ ] Audit trail for all workflow actions

---

## Phase 4: Output Generation & Gallery (Week 10-11)

### Objective
Generate multiple output formats with proper watermarking and export controls.

### 4.1 Output Formats

| Format | Description | Use Case |
|--------|-------------|----------|
| Full SOP (PDF) | Complete document with all sections | Master record, printing |
| Job Aid (1-page) | Critical steps + emergency response | Field quick reference |
| Checklist | Numbered steps with checkboxes | Shift execution tracking |
| Mobile View | Responsive HTML, optimized for phones | Field technician access |

### 4.2 PDF Generation Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   SOP Content   │────▶│    Template     │────▶│    PDF/HTML     │
│   (JSON)        │     │    Engine       │     │    Output       │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌─────────────────┐
                        │  - Watermarks   │
                        │  - Signatures   │
                        │  - Citations    │
                        │  - Branding     │
                        └─────────────────┘
```

**Implementation using React-PDF:**

```typescript
// lib/output/pdf-renderer.ts
import { pdf, Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

export async function generateSOPPdf(sop: SOP, options: PDFOptions): Promise<Blob> {
  const isApproved = sop.status === "approved" || sop.status === "published";

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Watermark for drafts */}
        {!isApproved && (
          <View style={styles.watermark}>
            <Text style={styles.watermarkText}>DRAFT - NOT FOR USE</Text>
          </View>
        )}

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{sop.content.title}</Text>
          <Text style={styles.sopId}>{sop.sopId} v{sop.version}</Text>
          <Text style={styles.riskBadge}>{sop.riskTier} RISK</Text>
        </View>

        {/* Purpose & Scope */}
        <Section title="Purpose">{sop.content.purpose}</Section>
        <Section title="Scope">{sop.content.scope}</Section>

        {/* Prerequisites */}
        <Section title="Prerequisites">
          {sop.content.prerequisites.map((prereq, i) => (
            <BulletItem key={i}>{prereq.item}</BulletItem>
          ))}
        </Section>

        {/* PPE Requirements */}
        <Section title="Required PPE">
          {sop.content.ppe.map((item, i) => (
            <PPEItem key={i} item={item} />
          ))}
        </Section>

        {/* Warnings */}
        {sop.content.warnings.map((warning, i) => (
          <WarningBox key={i} type={warning.type}>
            {warning.message}
            {warning.citationId && <CitationRef id={warning.citationId} />}
          </WarningBox>
        ))}

        {/* Procedure Steps */}
        <Section title="Procedure">
          {sop.content.steps.map((step) => (
            <ProcedureStep key={step.number} step={step} />
          ))}
        </Section>

        {/* Emergency Procedures */}
        <Section title="Emergency Procedures">
          {sop.content.emergencyProcedures.map((proc, i) => (
            <EmergencyItem key={i} condition={proc.condition} action={proc.action} />
          ))}
        </Section>

        {/* Signature Block */}
        {options.includeSignatures && (
          <SignatureBlock sop={sop} reviews={options.reviews} />
        )}

        {/* References Appendix */}
        <ReferencesAppendix references={sop.content.references} />

        {/* Footer */}
        <Footer
          sopId={sop.sopId}
          version={sop.version}
          generatedAt={sop.generatedAt}
          nextReviewDate={sop.nextReviewDate}
        />
      </Page>
    </Document>
  );

  return await pdf(doc).toBlob();
}
```

### 4.3 Job Aid Format

```typescript
// lib/output/job-aid-renderer.ts
export async function generateJobAidPdf(sop: SOP): Promise<Blob> {
  // Extract critical information only
  const criticalSteps = sop.content.steps.filter(s => s.isSafetyCheckpoint);
  const dangerWarnings = sop.content.warnings.filter(w => w.type === "danger");

  const doc = (
    <Document>
      <Page size="A4" style={styles.jobAidPage}>
        {/* Large title */}
        <View style={styles.jobAidHeader}>
          <Text style={styles.jobAidTitle}>{sop.content.title}</Text>
          <Text style={styles.equipmentName}>{sop.asset?.name}</Text>
        </View>

        {/* DANGER callout box */}
        {dangerWarnings.length > 0 && (
          <View style={styles.dangerBox}>
            <Text style={styles.dangerTitle}>⚠️ DANGER</Text>
            {dangerWarnings.map((w, i) => (
              <Text key={i} style={styles.dangerText}>{w.message}</Text>
            ))}
          </View>
        )}

        {/* Critical steps (numbered, large font) */}
        <View style={styles.stepsSection}>
          {criticalSteps.map((step, i) => (
            <View key={i} style={styles.criticalStep}>
              <Text style={styles.stepNumber}>{i + 1}</Text>
              <Text style={styles.stepText}>{step.instruction}</Text>
            </View>
          ))}
        </View>

        {/* Emergency Response Box */}
        <View style={styles.emergencyBox}>
          <Text style={styles.emergencyTitle}>IF EMERGENCY:</Text>
          {sop.content.emergencyProcedures.slice(0, 3).map((proc, i) => (
            <View key={i} style={styles.emergencyItem}>
              <Text style={styles.emergencyCondition}>{proc.condition} →</Text>
              <Text style={styles.emergencyAction}>{proc.action}</Text>
            </View>
          ))}
        </View>

        {/* QR code to full SOP (optional) */}
        <QRCode value={`${APP_URL}/sops/${sop._id}`} />
      </Page>
    </Document>
  );

  return await pdf(doc).toBlob();
}
```

### 4.4 Output Gallery Component

```tsx
// components/sop/output/output-gallery.tsx
export function OutputGallery({ sopId }: { sopId: string }) {
  const sop = useQuery(api.sops.get, { id: sopId });
  const outputs = useQuery(api.sops.getOutputs, { sopId });

  const generateOutput = useMutation(api.sops.generateOutput);
  const [generating, setGenerating] = useState<string | null>(null);

  const formats = [
    { id: "full_pdf", name: "Full SOP", icon: FileText, pages: "~9 pages" },
    { id: "job_aid", name: "Job Aid", icon: ClipboardList, pages: "1 page" },
    { id: "checklist", name: "Checklist", icon: CheckSquare, pages: "1-2 pages" },
    { id: "mobile", name: "Mobile View", icon: Smartphone, pages: "Web" },
  ];

  const isPublished = sop?.status === "published";

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {formats.map((format) => {
        const output = outputs?.find(o => o.format === format.id);
        return (
          <Card key={format.id} className="relative">
            {!isPublished && (
              <Badge variant="destructive" className="absolute top-2 right-2">
                DRAFT
              </Badge>
            )}
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <format.icon className="w-12 h-12 mb-4 text-muted-foreground" />
                <h3 className="font-semibold">{format.name}</h3>
                <p className="text-sm text-muted-foreground">{format.pages}</p>
              </div>
            </CardContent>
            <CardFooter className="flex gap-2">
              {output ? (
                <>
                  <Button variant="outline" size="sm" asChild>
                    <a href={output.url} target="_blank">Preview</a>
                  </Button>
                  <Button size="sm" asChild>
                    <a href={output.downloadUrl} download>Download</a>
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  className="w-full"
                  disabled={generating === format.id}
                  onClick={async () => {
                    setGenerating(format.id);
                    await generateOutput({ sopId, format: format.id });
                    setGenerating(null);
                  }}
                >
                  {generating === format.id ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Generate
                </Button>
              )}
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
```

### 4.5 Deliverables

- [ ] Full SOP PDF renderer with all sections
- [ ] Job Aid 1-page format
- [ ] Checklist format for field use
- [ ] Mobile-optimized HTML view
- [ ] Draft watermarking system
- [ ] Signature block rendering
- [ ] Citation appendix generation
- [ ] Output Gallery UI component
- [ ] Download/export controls

---

## Phase 5: Batch Operations & Capacity Planning (Week 12-13)

### Objective
Enable bulk SOP generation with review capacity projections.

### 5.1 Batch Generation Flow

```
┌──────────────────────────────────────────────────────────────────────┐
│                      BATCH GENERATION FLOW                           │
└──────────────────────────────────────────────────────────────────────┘

 ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
 │ Select  │────▶│ Preview │────▶│ Queue   │────▶│ Process │
 │ Scope   │     │ & Plan  │     │ Jobs    │     │ Jobs    │
 └─────────┘     └─────────┘     └─────────┘     └─────────┘
      │               │               │               │
      ▼               ▼               ▼               ▼
 Sites         Projected        Scheduled      Real-time
 Equipment     SOP Count        Generation     Progress
 Tasks         Risk Dist.       Timeline       Dashboard
               Review Est.
```

### 5.2 Capacity Planning Model

```typescript
// lib/capacity/planning.ts

interface CapacityConfig {
  // Reviewer capacity (reviews per day)
  safetySpecialist: number; // e.g., 8
  technicalSME: number;     // e.g., 12
  ehsManager: number;       // e.g., 6

  // SLA targets (days)
  highRiskSLA: number;      // e.g., 5
  mediumRiskSLA: number;    // e.g., 3
  lowRiskSLA: number;       // e.g., 1

  // Working schedule
  workingDaysPerWeek: number;
  excludedDates: Date[];    // holidays
}

interface BatchScope {
  siteIds: string[];
  equipmentClasses: string[];
  taskTypes: string[];
}

export async function calculateBatchProjection(
  scope: BatchScope,
  config: CapacityConfig,
  db: ConvexDB
): Promise<BatchProjection> {
  // 1. Calculate SOP count by risk tier
  const sopEstimates = await estimateSOPCount(scope, db);

  // 2. Calculate review workload
  const reviewWorkload = {
    safetyReviews: sopEstimates.HIGH + sopEstimates.MEDIUM,
    smeReviews: sopEstimates.HIGH + sopEstimates.MEDIUM,
    ehsReviews: sopEstimates.HIGH,
  };

  // 3. Calculate review days needed
  const reviewDays = {
    safety: Math.ceil(reviewWorkload.safetyReviews / config.safetySpecialist),
    sme: Math.ceil(reviewWorkload.smeReviews / config.technicalSME),
    ehs: Math.ceil(reviewWorkload.ehsReviews / config.ehsManager),
  };

  // 4. Calculate critical path (sequential for HIGH risk)
  const criticalPathDays = reviewDays.safety + reviewDays.sme + reviewDays.ehs;

  // 5. Project completion dates
  const startDate = new Date();
  const completionDate = addWorkingDays(startDate, criticalPathDays, config);

  // 6. Generate schedule breakdown
  const schedule = generateSchedule(sopEstimates, reviewDays, startDate, config);

  return {
    totalSOPs: sopEstimates.total,
    byRiskTier: {
      HIGH: sopEstimates.HIGH,
      MEDIUM: sopEstimates.MEDIUM,
      LOW: sopEstimates.LOW,
    },
    reviewWorkload,
    estimatedReviewHours: calculateTotalHours(reviewWorkload, config),
    projectedCompletionDate: completionDate,
    schedule,
    bottleneck: identifyBottleneck(reviewDays),
    recommendations: generateRecommendations(reviewDays, config),
  };
}

function generateRecommendations(
  reviewDays: ReviewDays,
  config: CapacityConfig
): string[] {
  const recommendations = [];

  if (reviewDays.ehs > 10) {
    recommendations.push(
      `EHS review is the bottleneck (${reviewDays.ehs} days). Consider adding EHS capacity or staggering batch releases.`
    );
  }

  if (reviewDays.safety > reviewDays.sme * 1.5) {
    recommendations.push(
      `Safety reviews are backing up. Consider cross-training SMEs for initial safety screening.`
    );
  }

  return recommendations;
}
```

### 5.3 Batch Operations UI

```tsx
// app/(dashboard)/batch/page.tsx
"use client";

export default function BatchOperationsPage() {
  const [scope, setScope] = useState<BatchScope>({
    siteIds: [],
    equipmentClasses: [],
    taskTypes: [],
  });

  const projection = useQuery(api.batch.calculateProjection, { scope });
  const activeJobs = useQuery(api.batch.listActiveJobs);

  const startBatch = useMutation(api.batch.start);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Batch SOP Generation"
        description="Generate SOPs for multiple assets with capacity planning"
      />

      {/* Scope Selection */}
      <Card>
        <CardHeader>
          <CardTitle>1. Select Scope</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <SiteMultiSelect
            selected={scope.siteIds}
            onChange={(siteIds) => setScope(s => ({ ...s, siteIds }))}
          />
          <EquipmentClassSelect
            selected={scope.equipmentClasses}
            onChange={(classes) => setScope(s => ({ ...s, equipmentClasses: classes }))}
          />
          <TaskTypeSelect
            selected={scope.taskTypes}
            onChange={(types) => setScope(s => ({ ...s, taskTypes: types }))}
          />
        </CardContent>
      </Card>

      {/* Projection Preview */}
      {projection && (
        <Card>
          <CardHeader>
            <CardTitle>2. Review Projection</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4 mb-6">
              <StatCard
                label="Total SOPs"
                value={projection.totalSOPs}
                icon={FileText}
              />
              <StatCard
                label="High Risk"
                value={projection.byRiskTier.HIGH}
                icon={AlertTriangle}
                variant="destructive"
              />
              <StatCard
                label="Review Hours"
                value={`${projection.estimatedReviewHours}h`}
                icon={Clock}
              />
              <StatCard
                label="Completion"
                value={formatDate(projection.projectedCompletionDate)}
                icon={Calendar}
              />
            </div>

            {/* Risk Distribution Chart */}
            <RiskDistributionChart data={projection.byRiskTier} />

            {/* Timeline Gantt */}
            <ReviewTimelineGantt schedule={projection.schedule} />

            {/* Recommendations */}
            {projection.recommendations.length > 0 && (
              <Alert>
                <AlertTitle>Recommendations</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4">
                    {projection.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Start Generation */}
      <Card>
        <CardHeader>
          <CardTitle>3. Start Generation</CardTitle>
        </CardHeader>
        <CardContent>
          <Button
            size="lg"
            disabled={!projection || projection.totalSOPs === 0}
            onClick={() => startBatch({ scope })}
          >
            Generate {projection?.totalSOPs || 0} SOPs
          </Button>
        </CardContent>
      </Card>

      {/* Active Jobs */}
      {activeJobs?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Active Batch Jobs</CardTitle>
          </CardHeader>
          <CardContent>
            {activeJobs.map(job => (
              <BatchJobProgress key={job._id} job={job} />
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
```

### 5.4 Queue Management

```typescript
// convex/batch.ts - Throttled batch processing
export const processQueue = internalAction({
  handler: async (ctx) => {
    // Get next batch of jobs (throttled)
    const pendingJobs = await ctx.runQuery(internal.batch.getPendingJobs, {
      limit: 5, // Process 5 at a time
    });

    for (const job of pendingJobs) {
      // Check reviewer capacity before generating more
      const pendingReviews = await ctx.runQuery(internal.reviews.countPending);

      if (pendingReviews.HIGH > REVIEW_QUEUE_THRESHOLD.HIGH) {
        // Pause HIGH risk generation until review queue clears
        await ctx.runMutation(internal.batch.pauseJob, {
          jobId: job._id,
          reason: "Review queue at capacity",
        });
        continue;
      }

      // Generate SOP
      await ctx.runAction(api.generation.orchestrator.generateSOP, {
        siteId: job.siteId,
        assetId: job.assetId,
        taskTemplateId: job.taskTemplateId,
        requestedBy: job.createdBy,
        batchId: job.batchId,
      });

      // Update job progress
      await ctx.runMutation(internal.batch.updateProgress, {
        batchId: job.batchId,
        completed: 1,
      });
    }

    // Schedule next batch if more pending
    const remaining = await ctx.runQuery(internal.batch.countPending);
    if (remaining > 0) {
      await ctx.scheduler.runAfter(5000, internal.batch.processQueue, {});
    }
  },
});
```

### 5.5 Deliverables

- [ ] Batch scope selection UI
- [ ] Capacity planning calculations
- [ ] Projection preview with timeline
- [ ] Throttled queue processing
- [ ] Real-time batch progress tracking
- [ ] Reviewer workload balancing
- [ ] Schedule visualization (Gantt chart)

---

## Phase 6: AI Decision Transparency & Chat (Week 14-15)

### Objective
Provide full visibility into AI decision-making and enable interactive chat assistance.

### 6.1 AI Decision Explorer

```tsx
// components/sop/ai-decisions/decision-explorer.tsx
export function AIDecisionExplorer({ sopId }: { sopId: string }) {
  const decisions = useQuery(api.aiDecisionLogs.listBySop, { sopId });
  const [selectedDecision, setSelectedDecision] = useState<string | null>(null);
  const [filter, setFilter] = useState<DecisionFilter>({ agent: "all" });

  const groupedDecisions = useMemo(() =>
    groupBy(decisions || [], "agentName"),
    [decisions]
  );

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Total Decisions"
          value={decisions?.length || 0}
        />
        <StatCard
          label="Requiring Validation"
          value={decisions?.filter(d => d.requiresHumanValidation).length || 0}
          variant="warning"
        />
        <StatCard
          label="Avg Confidence"
          value={`${Math.round((decisions?.reduce((a, d) => a + d.confidence, 0) / (decisions?.length || 1)) * 100)}%`}
        />
        <StatCard
          label="Citations Used"
          value={[...new Set(decisions?.flatMap(d => d.evidenceIds) || [])].length}
        />
      </div>

      {/* Agent Filter */}
      <Tabs value={filter.agent} onValueChange={(v) => setFilter({ agent: v })}>
        <TabsList>
          <TabsTrigger value="all">All Agents</TabsTrigger>
          <TabsTrigger value="oem_extraction">OEM Extraction</TabsTrigger>
          <TabsTrigger value="regulatory_mapping">Regulatory</TabsTrigger>
          <TabsTrigger value="contextualization">Context</TabsTrigger>
          <TabsTrigger value="draft_generation">Draft</TabsTrigger>
          <TabsTrigger value="qa_validation">QA</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Decision List */}
      <div className="space-y-2">
        {(filter.agent === "all" ? decisions : groupedDecisions[filter.agent] || [])
          ?.map(decision => (
            <DecisionCard
              key={decision._id}
              decision={decision}
              isSelected={selectedDecision === decision._id}
              onSelect={() => setSelectedDecision(decision._id)}
            />
          ))}
      </div>

      {/* Decision Detail Panel */}
      {selectedDecision && (
        <DecisionDetailPanel
          decision={decisions?.find(d => d._id === selectedDecision)}
          onClose={() => setSelectedDecision(null)}
        />
      )}
    </div>
  );
}

function DecisionCard({ decision, isSelected, onSelect }: DecisionCardProps) {
  return (
    <Card
      className={cn(
        "cursor-pointer transition-colors",
        isSelected && "border-primary",
        decision.requiresHumanValidation && "border-l-4 border-l-yellow-500"
      )}
      onClick={onSelect}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <Badge variant="outline">{decision.agentName}</Badge>
            <Badge variant="secondary" className="ml-2">{decision.decisionType}</Badge>
            {decision.requiresHumanValidation && (
              <Badge variant="warning" className="ml-2">Needs Review</Badge>
            )}
          </div>
          <ConfidenceIndicator value={decision.confidence} />
        </div>
        <p className="mt-2 font-medium">{decision.decision}</p>
        <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
          {decision.rationale}
        </p>
        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <span>{decision.evidenceIds.length} citations</span>
          <span>•</span>
          <span>{formatDistanceToNow(decision.createdAt)} ago</span>
        </div>
      </CardContent>
    </Card>
  );
}
```

### 6.2 Chat Assistant Implementation

```typescript
// convex/chat.ts - Chat action with context-aware responses
export const sendMessage = action({
  args: {
    conversationId: v.optional(v.id("chatConversations")),
    message: v.string(),
    context: v.optional(v.object({
      sopId: v.optional(v.id("sops")),
      assetId: v.optional(v.id("assets")),
      pageContext: v.optional(v.string()),
    })),
  },
  handler: async (ctx, args) => {
    // 1. Get or create conversation
    const conversationId = args.conversationId ||
      await ctx.runMutation(internal.chat.createConversation, {});

    // 2. Store user message
    await ctx.runMutation(internal.chat.addMessage, {
      conversationId,
      role: "user",
      content: args.message,
    });

    // 3. Build context
    const contextData = await buildChatContext(ctx, args.context);

    // 4. Retrieve relevant knowledge
    const relevantDocs = await ctx.runAction(api.documents.searchRelevantContent, {
      query: args.message,
      documentTypes: ["oem_manual", "regulation", "internal_standard"],
      limit: 5,
    });

    // 5. Generate response with Gemini
    const systemPrompt = buildChatSystemPrompt(contextData, relevantDocs);
    const conversationHistory = await ctx.runQuery(internal.chat.getHistory, {
      conversationId,
      limit: 10,
    });

    const response = await callGemini({
      system: systemPrompt,
      messages: [
        ...conversationHistory.map(m => ({
          role: m.role,
          content: m.content,
        })),
        { role: "user", content: args.message },
      ],
    });

    // 6. Store assistant response
    await ctx.runMutation(internal.chat.addMessage, {
      conversationId,
      role: "assistant",
      content: response.text,
      citations: response.citations,
    });

    return {
      conversationId,
      response: response.text,
      citations: response.citations,
    };
  },
});

function buildChatSystemPrompt(context: ContextData, docs: RetrievedDoc[]): string {
  return `You are an AI assistant specialized in Standard Operating Procedures (SOPs) for equipment maintenance.

CURRENT CONTEXT:
${context.sop ? `- Viewing SOP: ${context.sop.content.title} (${context.sop.sopId})` : ""}
${context.asset ? `- Asset: ${context.asset.name} (${context.asset.manufacturer} ${context.asset.model})` : ""}
${context.page ? `- Current page: ${context.page}` : ""}

RELEVANT DOCUMENTATION:
${docs.map(d => `[${d.citation.documentId}] ${d.content}`).join("\n\n")}

GUIDELINES:
1. Always cite sources when referencing procedures or regulations
2. Flag any safety-critical information clearly
3. If uncertain, recommend consulting the full SOP or relevant SME
4. Never provide medical or emergency response advice - direct to proper channels
5. Keep responses concise and actionable`;
}
```

### 6.3 Chat UI Component

```tsx
// components/chat/chat-panel.tsx
"use client";

export function ChatPanel({ isOpen, onClose, context }: ChatPanelProps) {
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);

  const messages = useQuery(
    api.chat.getMessages,
    conversationId ? { conversationId } : "skip"
  );

  const sendMessage = useAction(api.chat.sendMessage);
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    setIsLoading(true);
    const response = await sendMessage({
      conversationId,
      message: input,
      context,
    });
    setConversationId(response.conversationId);
    setInput("");
    setIsLoading(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-[400px] p-0 flex flex-col">
        <SheetHeader className="p-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <Bot className="w-5 h-5" />
            SOP Assistant
          </SheetTitle>
          <SheetDescription>
            Ask questions about SOPs, procedures, or equipment
          </SheetDescription>
        </SheetHeader>

        {/* Messages */}
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {messages?.map((message) => (
            <ChatMessage key={message._id} message={message} />
          ))}
          {isLoading && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              Thinking...
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-4 border-t">
          <form onSubmit={(e) => { e.preventDefault(); handleSend(); }}>
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about procedures, safety, regulations..."
                disabled={isLoading}
              />
              <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ChatMessage({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={cn(
      "flex gap-3",
      isUser && "flex-row-reverse"
    )}>
      <Avatar className="w-8 h-8">
        {isUser ? (
          <AvatarFallback>U</AvatarFallback>
        ) : (
          <AvatarFallback className="bg-primary text-primary-foreground">
            <Bot className="w-4 h-4" />
          </AvatarFallback>
        )}
      </Avatar>
      <div className={cn(
        "flex-1 rounded-lg p-3",
        isUser ? "bg-primary text-primary-foreground" : "bg-muted"
      )}>
        <ReactMarkdown className="prose prose-sm dark:prose-invert">
          {message.content}
        </ReactMarkdown>
        {message.citations?.length > 0 && (
          <div className="mt-2 pt-2 border-t border-border/50">
            <p className="text-xs font-medium mb-1">Sources:</p>
            {message.citations.map((citation, i) => (
              <CitationLink key={i} citation={citation} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

### 6.4 Deliverables

- [ ] AI Decision Explorer UI
- [ ] Decision filtering by agent/type
- [ ] Confidence visualization
- [ ] Citation linking from decisions
- [ ] Chat conversation storage
- [ ] Context-aware chat responses
- [ ] Chat UI with markdown rendering
- [ ] Citation display in chat responses

---

## Phase 7: Polish & Production Hardening (Week 16-18)

### Objective
Prepare for production deployment with security, performance, and UX refinements.

### 7.1 Security Enhancements

**RBAC Implementation:**

```typescript
// convex/auth.ts - Role-based access control
export const ROLES = {
  ADMIN: "admin",
  AUTHOR: "author",
  SAFETY_SPECIALIST: "safety_specialist",
  SME: "sme",
  EHS_MANAGER: "ehs_manager",
  VIEWER: "viewer",
} as const;

export const PERMISSIONS = {
  // SOP permissions
  "sop:create": [ROLES.ADMIN, ROLES.AUTHOR],
  "sop:edit": [ROLES.ADMIN, ROLES.AUTHOR],
  "sop:delete": [ROLES.ADMIN],
  "sop:approve:safety": [ROLES.ADMIN, ROLES.SAFETY_SPECIALIST],
  "sop:approve:sme": [ROLES.ADMIN, ROLES.SME],
  "sop:approve:ehs": [ROLES.ADMIN, ROLES.EHS_MANAGER],
  "sop:publish": [ROLES.ADMIN, ROLES.EHS_MANAGER],

  // Document permissions
  "document:upload": [ROLES.ADMIN, ROLES.AUTHOR],
  "document:delete": [ROLES.ADMIN],

  // Batch permissions
  "batch:create": [ROLES.ADMIN, ROLES.AUTHOR],
  "batch:cancel": [ROLES.ADMIN],
} as const;

export function requirePermission(permission: keyof typeof PERMISSIONS) {
  return async (ctx: QueryCtx | MutationCtx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Unauthenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) throw new ConvexError("User not found");

    const allowedRoles = PERMISSIONS[permission];
    if (!allowedRoles.includes(user.role)) {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: `Permission denied: ${permission}`,
        requiredRoles: allowedRoles,
        userRole: user.role,
      });
    }

    return user;
  };
}
```

### 7.2 Performance Optimizations

```typescript
// Convex query optimization patterns

// 1. Pagination for large lists
export const listSOPs = query({
  args: {
    status: v.optional(v.string()),
    cursor: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 20;

    let query = ctx.db.query("sops");

    if (args.status) {
      query = query.withIndex("by_status", (q) => q.eq("status", args.status));
    }

    if (args.cursor) {
      query = query.filter((q) => q.gt(q.field("_id"), args.cursor));
    }

    const items = await query.order("desc").take(limit + 1);

    const hasMore = items.length > limit;
    const results = hasMore ? items.slice(0, -1) : items;
    const nextCursor = hasMore ? results[results.length - 1]._id : null;

    return {
      items: results,
      nextCursor,
      hasMore,
    };
  },
});

// 2. Selective field loading
export const getSOPSummary = query({
  args: { id: v.id("sops") },
  handler: async (ctx, args) => {
    const sop = await ctx.db.get(args.id);
    if (!sop) return null;

    // Return only needed fields for list view
    return {
      _id: sop._id,
      sopId: sop.sopId,
      title: sop.content.title,
      status: sop.status,
      riskTier: sop.riskTier,
      updatedAt: sop.updatedAt,
    };
  },
});

// 3. Cached aggregations via scheduled functions
export const updateDashboardStats = internalMutation({
  handler: async (ctx) => {
    const stats = {
      totalSOPs: await ctx.db.query("sops").collect().then(s => s.length),
      byStatus: {},
      byRiskTier: {},
      pendingReviews: await ctx.db.query("reviews")
        .filter(q => q.eq(q.field("decision"), null))
        .collect()
        .then(r => r.length),
      // ... more aggregations
    };

    await ctx.db.patch(STATS_DOC_ID, { stats, updatedAt: Date.now() });
  },
});
```

### 7.3 Error Handling & Monitoring

```typescript
// lib/errors.ts - Centralized error handling
export class SOPError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "SOPError";
  }
}

export const ERROR_CODES = {
  GENERATION_FAILED: "GENERATION_FAILED",
  PUBLISH_BLOCKED: "PUBLISH_BLOCKED",
  SIGNATURE_REQUIRED: "SIGNATURE_REQUIRED",
  PERMISSION_DENIED: "PERMISSION_DENIED",
  DOCUMENT_PARSE_ERROR: "DOCUMENT_PARSE_ERROR",
  AI_RATE_LIMITED: "AI_RATE_LIMITED",
} as const;

// convex/monitoring.ts - Error logging
export const logError = mutation({
  args: {
    code: v.string(),
    message: v.string(),
    stack: v.optional(v.string()),
    context: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("errorLogs", {
      ...args,
      timestamp: Date.now(),
      resolved: false,
    });
  },
});
```

### 7.4 UX Polish Checklist

- [ ] **Loading States:** Skeleton loaders for all data-dependent views
- [ ] **Empty States:** Helpful messages and CTAs when no data
- [ ] **Error States:** User-friendly error messages with recovery actions
- [ ] **Toast Notifications:** Consistent success/error/info messaging
- [ ] **Keyboard Navigation:** Full accessibility for power users
- [ ] **Mobile Responsiveness:** Tablet and phone layouts
- [ ] **Dark Mode:** Complete theme support
- [ ] **Animations:** Smooth transitions with Framer Motion
- [ ] **Form Validation:** Inline validation with Zod
- [ ] **Confirmation Dialogs:** For destructive actions

### 7.5 Deliverables

- [ ] RBAC implementation with Clerk
- [ ] Query pagination and optimization
- [ ] Error handling and logging
- [ ] Performance monitoring setup
- [ ] Accessibility audit and fixes
- [ ] Mobile-responsive layouts
- [ ] Loading/empty/error state components
- [ ] E2E test suite

---

## Summary Timeline

| Phase | Duration | Key Deliverables |
|-------|----------|------------------|
| **Phase 0** | Week 1-2 | Data model, project restructure, migration |
| **Phase 1** | Week 3-4 | Document ingestion, RAG pipeline |
| **Phase 2** | Week 5-7 | SOP generation pipeline, 5 agents |
| **Phase 3** | Week 8-9 | Review workflow, governance, signatures |
| **Phase 4** | Week 10-11 | Output formats, PDF generation, gallery |
| **Phase 5** | Week 12-13 | Batch operations, capacity planning |
| **Phase 6** | Week 14-15 | AI transparency, chat assistant |
| **Phase 7** | Week 16-18 | Security, performance, polish |

**Total Estimated Duration:** 18 weeks (4.5 months)

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Gemini rate limits during batch | Implement exponential backoff, queue throttling |
| PDF parsing accuracy | Human-curated validation set, fallback to manual tagging |
| Review bottlenecks | Capacity planning alerts, priority routing |
| Scope creep | Strict MVP scope, phased feature rollout |
| Data loss | Convex automatic backups, audit trail preservation |

---

## Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Draft generation time | < 60 seconds | Avg latency metric |
| Safety classification accuracy | > 95% | Golden set validation |
| Citation coverage | > 90% of critical steps | QA check pass rate |
| Review throughput | 8+ HIGH risk SOPs/day | Workflow analytics |
| User adoption | > 80% of SOPs via system | Usage analytics |
| Publish compliance | 100% gated for HIGH risk | Audit log verification |

---

## Appendix A: Technology Decisions

### Why Not CrewAI?

While CrewAI provides an excellent multi-agent framework, the decision to stay with direct Gemini orchestration via Convex is based on:

1. **Simplicity:** Single AI provider, no additional framework dependencies
2. **Observability:** Full control over prompts, logging, and debugging
3. **Real-time:** Native Convex subscriptions for progress updates
4. **Cost:** Direct API calls without framework overhead
5. **Auditability:** Complete lineage of every AI decision for compliance

### Why Convex vs Traditional Backend?

1. **Real-time by default:** Subscriptions enable live progress updates
2. **Type safety:** End-to-end TypeScript from schema to UI
3. **Serverless scaling:** Automatic scaling for batch operations
4. **Built-in file storage:** Native support for document uploads
5. **ACID transactions:** Data consistency for approval workflows

---

## Appendix B: Sample Prompts

### OEM Extraction Prompt Template

```
You are an expert at extracting maintenance procedures from OEM equipment manuals.

TASK: Extract the procedure for "{task_name}" for {manufacturer} {model}

EQUIPMENT CONTEXT:
- Equipment Class: {equipment_class}
- Hazard Classifications: {hazard_classes}
- Installation Date: {install_date}

RETRIEVED CONTENT:
{retrieved_chunks}

OUTPUT REQUIREMENTS:
1. Extract numbered procedure steps with exact OEM wording where available
2. Mark each step with a confidence score (0.0-1.0)
3. Include citation references (document, page, section) for each step
4. Flag safety-critical steps (lockout, PPE changes, hazard exposure)
5. Extract warnings/cautions with their severity level
6. Note any prerequisites or required tools mentioned

OUTPUT FORMAT:
{
  "steps": [...],
  "warnings": [...],
  "prerequisites": [...],
  "required_tools": [...],
  "safety_checkpoints": [...]
}

If information is not found in the provided content, indicate this clearly rather than generating content.
```

---

*Document prepared for BP SOP Command Center refactoring initiative.*
