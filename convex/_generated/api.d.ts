/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as aiDecisionLogs from "../aiDecisionLogs.js";
import type * as assets from "../assets.js";
import type * as audit from "../audit.js";
import type * as chat from "../chat.js";
import type * as documents from "../documents.js";
import type * as exports from "../exports.js";
import type * as generation_agents_contextualization from "../generation/agents/contextualization.js";
import type * as generation_agents_draftGeneration from "../generation/agents/draftGeneration.js";
import type * as generation_agents_index from "../generation/agents/index.js";
import type * as generation_agents_oemExtraction from "../generation/agents/oemExtraction.js";
import type * as generation_agents_qaValidation from "../generation/agents/qaValidation.js";
import type * as generation_agents_regulatoryMapping from "../generation/agents/regulatoryMapping.js";
import type * as generation_documentProcessor from "../generation/documentProcessor.js";
import type * as generation_jobs from "../generation/jobs.js";
import type * as generation_orchestrator from "../generation/orchestrator.js";
import type * as generation_rag from "../generation/rag.js";
import type * as ingestProcessor from "../ingestProcessor.js";
import type * as ingestReportAssets from "../ingestReportAssets.js";
import type * as ingestReports from "../ingestReports.js";
import type * as inventoryItems from "../inventoryItems.js";
import type * as reviews from "../reviews.js";
import type * as seed from "../seed.js";
import type * as sites from "../sites.js";
import type * as sops from "../sops.js";
import type * as taskTemplates from "../taskTemplates.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  aiDecisionLogs: typeof aiDecisionLogs;
  assets: typeof assets;
  audit: typeof audit;
  chat: typeof chat;
  documents: typeof documents;
  exports: typeof exports;
  "generation/agents/contextualization": typeof generation_agents_contextualization;
  "generation/agents/draftGeneration": typeof generation_agents_draftGeneration;
  "generation/agents/index": typeof generation_agents_index;
  "generation/agents/oemExtraction": typeof generation_agents_oemExtraction;
  "generation/agents/qaValidation": typeof generation_agents_qaValidation;
  "generation/agents/regulatoryMapping": typeof generation_agents_regulatoryMapping;
  "generation/documentProcessor": typeof generation_documentProcessor;
  "generation/jobs": typeof generation_jobs;
  "generation/orchestrator": typeof generation_orchestrator;
  "generation/rag": typeof generation_rag;
  ingestProcessor: typeof ingestProcessor;
  ingestReportAssets: typeof ingestReportAssets;
  ingestReports: typeof ingestReports;
  inventoryItems: typeof inventoryItems;
  reviews: typeof reviews;
  seed: typeof seed;
  sites: typeof sites;
  sops: typeof sops;
  taskTemplates: typeof taskTemplates;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
