"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import { internal, api } from "./_generated/api";

// ==========================================================================
// CONFIGURATION
// ==========================================================================

const EQUIPMENT_CLASSES = [
  "fuel_dispenser",
  "electrical_panel",
  "hvac",
  "pump",
  "compressor",
  "generator",
  "tank",
  "underground_storage_tank",
  "valve",
  "meter",
  "sensor",
  "motor",
  "transformer",
  "other",
];

// ==========================================================================
// PROCESS FIRST PAGE - Extract Address
// ==========================================================================

/**
 * Extract address from the first page of a utility report
 */
export const processFirstPage = action({
  args: {
    reportId: v.id("ingestReports"),
  },
  handler: async (ctx, args) => {
    try {
      // 1. Update status to extracting_address
      await ctx.runMutation(internal.ingestReports.updateStatus, {
        id: args.reportId,
        status: "extracting_address",
      });

      // 2. Get report info
      const report = await ctx.runQuery(api.ingestReports.get, { id: args.reportId });
      if (!report) {
        throw new Error("Report not found");
      }

      // 3. Get file from storage
      const fileUrl = await ctx.storage.getUrl(report.fileId);
      if (!fileUrl) {
        throw new Error("File not found in storage");
      }

      // 4. Fetch and extract text from first page
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`);
      }

      const buffer = await response.arrayBuffer();
      const firstPageText = await extractFirstPageText(Buffer.from(buffer));

      if (!firstPageText || firstPageText.length < 10) {
        throw new Error("Could not extract text from first page");
      }

      // 5. Use Gemini to extract address
      const extractedAddress = await extractAddressWithAI(firstPageText);

      // 6. Store extracted address
      await ctx.runMutation(internal.ingestReports.setExtractedAddress, {
        id: args.reportId,
        extractedAddress,
      });

      return { success: true, extractedAddress };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      await ctx.runMutation(internal.ingestReports.updateStatus, {
        id: args.reportId,
        status: "failed",
        error: errorMessage,
      });

      return { success: false, error: errorMessage };
    }
  },
});

// ==========================================================================
// PROCESS ALL PAGES - Extract Assets
// ==========================================================================

/**
 * Extract assets from all pages (except first) of a utility report
 */
export const processAllPages = action({
  args: {
    reportId: v.id("ingestReports"),
  },
  handler: async (ctx, args) => {
    try {
      // 1. Update status to extracting_assets
      await ctx.runMutation(internal.ingestReports.updateStatus, {
        id: args.reportId,
        status: "extracting_assets",
      });

      // 2. Get report info
      const report = await ctx.runQuery(api.ingestReports.get, { id: args.reportId });
      if (!report) {
        throw new Error("Report not found");
      }

      // 3. Get file from storage
      const fileUrl = await ctx.storage.getUrl(report.fileId);
      if (!fileUrl) {
        throw new Error("File not found in storage");
      }

      // 4. Fetch the PDF
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`);
      }

      const buffer = await response.arrayBuffer();

      // 5. Extract text from all pages
      const pageTexts = await extractAllPagesText(Buffer.from(buffer));

      // 6. Process each page (skip first page which has address)
      const assets: Array<{
        ingestReportId: typeof args.reportId;
        pageNumber: number;
        rawTitle: string;
        rawManufacturer?: string;
        suggestedName: string;
        suggestedEquipmentClass: string;
        suggestedManufacturer: string;
        classificationConfidence: number;
      }> = [];

      for (let i = 1; i < pageTexts.length; i++) {
        const pageText = pageTexts[i];
        if (!pageText || pageText.trim().length < 20) {
          continue; // Skip empty or nearly empty pages
        }

        try {
          // Extract asset info using AI (may return multiple assets per page)
          const pageAssets = await extractAssetsFromPageWithAI(pageText, i + 1);

          if (pageAssets && pageAssets.length > 0) {
            for (const assetInfo of pageAssets) {
              assets.push({
                ingestReportId: args.reportId,
                pageNumber: i + 1,
                ...assetInfo,
              });
            }
          }

          // Update progress
          await ctx.runMutation(internal.ingestReports.updateProgress, {
            id: args.reportId,
            currentPage: i + 1,
            assetsExtracted: assets.length,
          });
        } catch (pageError) {
          console.error(`Error processing page ${i + 1}:`, pageError);
          // Continue with other pages even if one fails
        }

        // Small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 200));
      }

      // 7. Store all extracted assets
      if (assets.length > 0) {
        await ctx.runMutation(internal.ingestReportAssets.createBatch, {
          assets,
        });
      }

      // 8. Update status to pending_asset_review
      await ctx.runMutation(internal.ingestReports.updateStatus, {
        id: args.reportId,
        status: "pending_asset_review",
      });

      return { success: true, assetsExtracted: assets.length };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      await ctx.runMutation(internal.ingestReports.updateStatus, {
        id: args.reportId,
        status: "failed",
        error: errorMessage,
      });

      return { success: false, error: errorMessage };
    }
  },
});

// ==========================================================================
// PDF TEXT EXTRACTION
// ==========================================================================

/**
 * Extract text from the first page only
 */
async function extractFirstPageText(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse/lib/pdf-parse.js");

    // Custom page render to extract only first page
    let firstPageText = "";
    const options = {
      max: 1, // Only parse first page
      // Custom page render function
      pagerender: function (pageData: { getTextContent: () => Promise<{ items: Array<{ str: string }> }> }) {
        return pageData.getTextContent().then(function (textContent: { items: Array<{ str: string }> }) {
          let text = "";
          for (const item of textContent.items) {
            text += item.str + " ";
          }
          return text;
        });
      },
    };

    const data = await pdfParse(buffer, options);
    firstPageText = data.text;

    // Clean up the text
    return cleanText(firstPageText);
  } catch (error) {
    console.error("First page extraction error:", error);
    throw new Error(`Failed to extract first page: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Extract text from all pages separately
 */
async function extractAllPagesText(buffer: Buffer): Promise<string[]> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse/lib/pdf-parse.js");

    const pageTexts: string[] = [];

    // First, get the total number of pages
    const data = await pdfParse(buffer);
    const numPages = data.numpages;

    // For each page, extract text separately
    // Unfortunately pdf-parse doesn't have great per-page support,
    // so we'll split by page markers or use heuristics
    const fullText = data.text;

    // Try to split by page breaks (common patterns)
    const pageBreakPatterns = [
      /\f/g, // Form feed character
      /Page \d+ of \d+/gi,
      /\n{3,}/g, // Multiple newlines often indicate page breaks
    ];

    // Use form feed first if present
    if (fullText.includes("\f")) {
      const pages = fullText.split("\f");
      for (const page of pages) {
        pageTexts.push(cleanText(page));
      }
    } else {
      // Fall back to splitting by large gaps or estimate
      // For utility reports, each equipment is typically on its own page
      // We'll use a simple heuristic: split into roughly equal chunks
      const avgCharsPerPage = Math.floor(fullText.length / numPages);

      for (let i = 0; i < numPages; i++) {
        const start = i * avgCharsPerPage;
        const end = Math.min((i + 1) * avgCharsPerPage, fullText.length);

        // Try to break at a paragraph boundary
        let actualEnd = end;
        if (i < numPages - 1) {
          const nextNewline = fullText.indexOf("\n\n", end - 100);
          if (nextNewline !== -1 && nextNewline < end + 200) {
            actualEnd = nextNewline;
          }
        }

        pageTexts.push(cleanText(fullText.substring(start, actualEnd)));
      }
    }

    console.log(`Extracted ${pageTexts.length} pages from PDF`);
    return pageTexts;
  } catch (error) {
    console.error("PDF page extraction error:", error);
    throw new Error(`Failed to extract pages: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Clean extracted text
 */
function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\t/g, " ")
    .replace(/ +/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ==========================================================================
// AI EXTRACTION FUNCTIONS
// ==========================================================================

/**
 * Extract address from text using Gemini AI
 */
async function extractAddressWithAI(pageText: string): Promise<{
  raw: string;
  parsed: {
    address: string;
    city: string;
    state: string;
    country: string;
    zipCode?: string;
  };
  confidence: number;
}> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY not configured");
  }

  const prompt = `Extract the address information from the following text, which is the first page of a utility report.

The address should include:
- Street address
- City
- State (use 2-letter abbreviation like TX, CA, VA)
- Country (assume USA if not specified)
- ZIP code if present

Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "address": "full street address including number",
  "city": "city name",
  "state": "2-letter state abbreviation",
  "country": "USA",
  "zipCode": "ZIP code or null if not found",
  "confidence": 0.0 to 1.0 confidence score
}

If you cannot find an address, return:
{
  "address": "Unknown",
  "city": "Unknown",
  "state": "XX",
  "country": "USA",
  "zipCode": null,
  "confidence": 0.0
}

Text to analyze:
${pageText.substring(0, 3000)}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 500,
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error: ${error}`);
  }

  const data = await response.json();
  const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

  // Parse the JSON response
  try {
    // Clean potential markdown code blocks
    const cleanedResponse = responseText
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();

    const parsed = JSON.parse(cleanedResponse);

    return {
      raw: pageText.substring(0, 500),
      parsed: {
        address: parsed.address || "Unknown",
        city: parsed.city || "Unknown",
        state: parsed.state || "XX",
        country: parsed.country || "USA",
        zipCode: parsed.zipCode || undefined,
      },
      confidence: parsed.confidence || 0.5,
    };
  } catch (parseError) {
    console.error("Failed to parse AI response:", responseText);
    return {
      raw: pageText.substring(0, 500),
      parsed: {
        address: "Unknown",
        city: "Unknown",
        state: "XX",
        country: "USA",
      },
      confidence: 0,
    };
  }
}

/**
 * Extract multiple assets from a page using Gemini AI
 * A single page may contain multiple pieces of equipment
 */
async function extractAssetsFromPageWithAI(
  pageText: string,
  pageNumber: number
): Promise<Array<{
  rawTitle: string;
  rawManufacturer?: string;
  suggestedName: string;
  suggestedEquipmentClass: string;
  suggestedManufacturer: string;
  classificationConfidence: number;
}>> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY not configured");
  }

  const prompt = `Analyze this page from a utility/equipment report and extract ALL asset/equipment information.

IMPORTANT: A single page may contain MULTIPLE pieces of equipment. Extract ALL of them.

This is page ${pageNumber} of a utility report.
For each piece of equipment found, identify:
1. The title or name of the equipment
2. The manufacturer name (may be in specs, header, or body text)
3. What type of equipment this is

Equipment classes to choose from:
${EQUIPMENT_CLASSES.join(", ")}

Return ONLY a valid JSON array (no markdown, no code blocks) with this structure:
[
  {
    "rawTitle": "exact title as it appears on the page",
    "rawManufacturer": "manufacturer name if found, or null",
    "suggestedName": "clean, standardized equipment name",
    "suggestedEquipmentClass": "one of the valid equipment classes above",
    "suggestedManufacturer": "manufacturer name or 'Unknown'",
    "confidence": 0.0 to 1.0 confidence score
  }
]

If this page doesn't contain any equipment information (e.g., it's a table of contents, summary, or blank), return an empty array:
[]

Page text:
${pageText.substring(0, 6000)}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2000, // Increased for multiple assets
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error: ${error}`);
  }

  const data = await response.json();
  const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

  // Parse the JSON response
  try {
    // Clean potential markdown code blocks
    const cleanedResponse = responseText
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();

    if (cleanedResponse === "[]" || cleanedResponse === "" || cleanedResponse === "null") {
      return [];
    }

    const parsed = JSON.parse(cleanedResponse);

    // Handle both array and single object responses
    const assetsArray = Array.isArray(parsed) ? parsed : [parsed];

    return assetsArray.map((asset, index) => {
      // Validate equipment class
      const equipmentClass = EQUIPMENT_CLASSES.includes(asset.suggestedEquipmentClass)
        ? asset.suggestedEquipmentClass
        : "other";

      return {
        rawTitle: asset.rawTitle || `Equipment ${index + 1} on Page ${pageNumber}`,
        rawManufacturer: asset.rawManufacturer || undefined,
        suggestedName: asset.suggestedName || asset.rawTitle || `Equipment ${pageNumber}-${index + 1}`,
        suggestedEquipmentClass: equipmentClass,
        suggestedManufacturer: asset.suggestedManufacturer || "Unknown",
        classificationConfidence: asset.confidence || 0.5,
      };
    });
  } catch (parseError) {
    console.error("Failed to parse AI response:", responseText);
    // Return empty array on parse failure
    return [];
  }
}
