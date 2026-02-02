"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

// ==========================================================================
// TYPES
// ==========================================================================

interface SOPContent {
  title: string;
  purpose: string;
  scope: string;
  prerequisites: Array<{ item: string; category: string }>;
  ppe: Array<{ item: string; required: boolean; specification?: string }>;
  warnings: Array<{ type: string; message: string; citationId?: string }>;
  steps: Array<{
    number: number;
    instruction: string;
    warnings?: string[];
    citationIds?: string[];
    isSafetyCheckpoint: boolean;
    checkpoints?: string[];
    notes?: string[];
  }>;
  emergencyProcedures: Array<{ condition: string; action: string }>;
  references: Array<{
    id: string;
    type: string;
    source: string;
    section?: string;
    page?: number;
  }>;
  revisionHistory: Array<{
    version: number;
    date: string;
    author: string;
    changes: string;
  }>;
}

// ==========================================================================
// EXPORT FORMATS
// ==========================================================================

/**
 * Generate HTML for SOP (can be used for PDF generation)
 */
export const generateHTML = action({
  args: {
    sopId: v.id("sops"),
    format: v.union(v.literal("full"), v.literal("jobaid"), v.literal("checklist")),
  },
  handler: async (ctx, args): Promise<{ html: string; title: string }> => {
    const sop = await ctx.runQuery(api.sops.getWithDetails, { id: args.sopId });
    if (!sop) {
      throw new Error("SOP not found");
    }

    const content = sop.content as SOPContent;

    switch (args.format) {
      case "full":
        return {
          html: generateFullSopHTML(sop, content),
          title: `${sop.sopNumber} - ${content.title}`,
        };
      case "jobaid":
        return {
          html: generateJobAidHTML(sop, content),
          title: `Job Aid - ${sop.sopNumber}`,
        };
      case "checklist":
        return {
          html: generateChecklistHTML(sop, content),
          title: `Checklist - ${sop.sopNumber}`,
        };
      default:
        throw new Error("Invalid format");
    }
  },
});

// ==========================================================================
// FULL SOP HTML
// ==========================================================================

function generateFullSopHTML(sop: any, content: SOPContent): string {
  const styles = `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; line-height: 1.5; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; }
      h1 { font-size: 24px; color: #003366; margin-bottom: 10px; }
      h2 { font-size: 18px; color: #003366; margin-top: 20px; margin-bottom: 10px; border-bottom: 2px solid #003366; padding-bottom: 5px; }
      h3 { font-size: 14px; color: #333; margin-top: 15px; margin-bottom: 5px; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 2px solid #003366; }
      .header-left { flex: 1; }
      .header-right { text-align: right; }
      .meta { font-size: 12px; color: #666; }
      .risk-badge { display: inline-block; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: bold; }
      .risk-high { background: #fecaca; color: #991b1b; }
      .risk-medium { background: #fef3c7; color: #92400e; }
      .risk-low { background: #d1fae5; color: #065f46; }
      .section { margin-bottom: 20px; }
      .warning-box { padding: 10px 15px; margin: 10px 0; border-radius: 4px; font-size: 13px; }
      .warning-danger { background: #fef2f2; border-left: 4px solid #ef4444; color: #991b1b; }
      .warning-warning { background: #fffbeb; border-left: 4px solid #f59e0b; color: #92400e; }
      .warning-caution { background: #eff6ff; border-left: 4px solid #3b82f6; color: #1e40af; }
      .ppe-list { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; }
      .ppe-item { padding: 4px 10px; background: #f3f4f6; border-radius: 4px; font-size: 12px; }
      .ppe-required { background: #fee2e2; }
      .step { margin: 15px 0; padding: 15px; border: 1px solid #e5e7eb; border-radius: 8px; }
      .step-safety { border-color: #fbbf24; background: #fffbeb; }
      .step-header { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
      .step-number { width: 28px; height: 28px; background: #003366; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: bold; }
      .step-safety .step-number { background: #f59e0b; }
      .step-instruction { flex: 1; font-size: 14px; }
      .step-notes { margin-top: 8px; padding-left: 38px; font-size: 12px; color: #666; }
      .step-warning { color: #dc2626; font-style: italic; }
      ul, ol { margin-left: 20px; }
      li { margin: 5px 0; }
      .emergency { background: #fef2f2; padding: 15px; border-radius: 8px; margin: 10px 0; }
      .emergency-title { font-weight: bold; color: #991b1b; margin-bottom: 5px; }
      table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 12px; }
      th, td { padding: 8px; text-align: left; border: 1px solid #e5e7eb; }
      th { background: #f3f4f6; font-weight: bold; }
      .footer { margin-top: 30px; padding-top: 15px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #666; }
      @media print { body { padding: 0; } .step { break-inside: avoid; } }
    </style>
  `;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${sop.sopNumber} - ${content.title}</title>
      ${styles}
    </head>
    <body>
      <div class="header">
        <div class="header-left">
          <h1>${content.title}</h1>
          <div class="meta">${sop.sopNumber} • Version ${sop.version}</div>
        </div>
        <div class="header-right">
          <span class="risk-badge risk-${sop.riskTier.toLowerCase()}">${sop.riskTier} RISK</span>
          <div class="meta" style="margin-top: 5px;">Status: ${sop.status.replace("_", " ").toUpperCase()}</div>
        </div>
      </div>

      <div class="section">
        <h2>Purpose</h2>
        <p>${content.purpose}</p>
      </div>

      <div class="section">
        <h2>Scope</h2>
        <p>${content.scope}</p>
      </div>

      ${content.warnings.length > 0 ? `
        <div class="section">
          <h2>Safety Warnings</h2>
          ${content.warnings.map(w => `
            <div class="warning-box warning-${w.type}">
              <strong>${w.type.toUpperCase()}:</strong> ${w.message}
            </div>
          `).join("")}
        </div>
      ` : ""}

      <div class="section">
        <h2>Required PPE</h2>
        <div class="ppe-list">
          ${content.ppe.map(p => `
            <span class="ppe-item ${p.required ? "ppe-required" : ""}">${p.item}${p.required ? " *" : ""}</span>
          `).join("")}
        </div>
        <div class="meta">* Required items</div>
      </div>

      <div class="section">
        <h2>Prerequisites</h2>
        <ul>
          ${content.prerequisites.map(p => `
            <li><strong>${p.category}:</strong> ${p.item}</li>
          `).join("")}
        </ul>
      </div>

      <div class="section">
        <h2>Procedure Steps</h2>
        ${content.steps.map(step => `
          <div class="step ${step.isSafetyCheckpoint ? "step-safety" : ""}">
            <div class="step-header">
              <span class="step-number">${step.number}</span>
              <span class="step-instruction">${step.instruction}</span>
            </div>
            ${step.warnings && step.warnings.length > 0 ? `
              <div class="step-notes">
                ${step.warnings.map(w => `<div class="step-warning">⚠️ ${w}</div>`).join("")}
              </div>
            ` : ""}
            ${step.notes && step.notes.length > 0 ? `
              <div class="step-notes">
                ${step.notes.map(n => `<div>📝 ${n}</div>`).join("")}
              </div>
            ` : ""}
            ${step.checkpoints && step.checkpoints.length > 0 ? `
              <div class="step-notes">
                ${step.checkpoints.map(c => `<div>✓ ${c}</div>`).join("")}
              </div>
            ` : ""}
          </div>
        `).join("")}
      </div>

      <div class="section">
        <h2>Emergency Procedures</h2>
        ${content.emergencyProcedures.map(ep => `
          <div class="emergency">
            <div class="emergency-title">${ep.condition}</div>
            <div>${ep.action}</div>
          </div>
        `).join("")}
      </div>

      <div class="section">
        <h2>References</h2>
        <table>
          <thead>
            <tr>
              <th>Source</th>
              <th>Type</th>
              <th>Section</th>
            </tr>
          </thead>
          <tbody>
            ${content.references.map(ref => `
              <tr>
                <td>${ref.source}</td>
                <td>${ref.type}</td>
                <td>${ref.section || "N/A"}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="footer">
        <p>Document: ${sop.sopNumber} | Version: ${sop.version} | Generated: ${new Date().toLocaleDateString()}</p>
        <p>This document is controlled. Printed copies are for reference only.</p>
      </div>
    </body>
    </html>
  `;
}

// ==========================================================================
// JOB AID HTML
// ==========================================================================

function generateJobAidHTML(sop: any, content: SOPContent): string {
  const styles = `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; line-height: 1.4; color: #333; max-width: 600px; margin: 0 auto; padding: 15px; font-size: 11px; }
      h1 { font-size: 16px; color: #003366; margin-bottom: 5px; }
      h2 { font-size: 12px; color: #003366; margin-top: 10px; margin-bottom: 5px; background: #f3f4f6; padding: 5px 8px; }
      .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 2px solid #003366; }
      .risk-badge { padding: 2px 8px; border-radius: 3px; font-size: 10px; font-weight: bold; }
      .risk-high { background: #fecaca; color: #991b1b; }
      .risk-medium { background: #fef3c7; color: #92400e; }
      .risk-low { background: #d1fae5; color: #065f46; }
      .warning-box { padding: 5px 8px; margin: 5px 0; border-radius: 3px; font-size: 10px; background: #fef3c7; border-left: 3px solid #f59e0b; }
      .ppe-list { display: flex; flex-wrap: wrap; gap: 4px; margin: 5px 0; }
      .ppe-item { padding: 2px 6px; background: #fee2e2; border-radius: 3px; font-size: 10px; }
      .step { margin: 8px 0; padding: 8px; border: 1px solid #e5e7eb; border-radius: 4px; display: flex; gap: 8px; }
      .step-safety { border-color: #fbbf24; background: #fffbeb; }
      .step-number { width: 20px; height: 20px; background: #003366; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: bold; flex-shrink: 0; }
      .step-safety .step-number { background: #f59e0b; }
      .step-content { flex: 1; }
      .step-warning { color: #dc2626; font-size: 9px; margin-top: 3px; }
      @media print { body { padding: 5px; } }
    </style>
  `;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Job Aid - ${sop.sopNumber}</title>
      ${styles}
    </head>
    <body>
      <div class="header">
        <div>
          <h1>${content.title}</h1>
          <div style="font-size: 10px; color: #666;">${sop.sopNumber}</div>
        </div>
        <span class="risk-badge risk-${sop.riskTier.toLowerCase()}">${sop.riskTier}</span>
      </div>

      ${content.warnings.filter(w => w.type === "danger").length > 0 ? `
        <div class="warning-box">
          <strong>⚠️ DANGER:</strong> ${content.warnings.filter(w => w.type === "danger").map(w => w.message).join("; ")}
        </div>
      ` : ""}

      <h2>Required PPE</h2>
      <div class="ppe-list">
        ${content.ppe.filter(p => p.required).map(p => `
          <span class="ppe-item">${p.item}</span>
        `).join("")}
      </div>

      <h2>Quick Steps</h2>
      ${content.steps.map(step => `
        <div class="step ${step.isSafetyCheckpoint ? "step-safety" : ""}">
          <span class="step-number">${step.number}</span>
          <div class="step-content">
            ${step.instruction}
            ${step.warnings && step.warnings.length > 0 ? `
              <div class="step-warning">⚠️ ${step.warnings[0]}</div>
            ` : ""}
          </div>
        </div>
      `).join("")}

      <h2>Emergency</h2>
      <div style="font-size: 10px;">
        ${content.emergencyProcedures.slice(0, 2).map(ep => `
          <div style="margin: 3px 0;"><strong>${ep.condition}:</strong> ${ep.action}</div>
        `).join("")}
      </div>

      <div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid #e5e7eb; font-size: 9px; color: #666;">
        ${sop.sopNumber} v${sop.version} | Full SOP available at company portal
      </div>
    </body>
    </html>
  `;
}

// ==========================================================================
// CHECKLIST HTML
// ==========================================================================

function generateChecklistHTML(sop: any, content: SOPContent): string {
  const styles = `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; line-height: 1.4; color: #333; max-width: 700px; margin: 0 auto; padding: 20px; }
      h1 { font-size: 18px; color: #003366; margin-bottom: 5px; }
      h2 { font-size: 14px; color: #003366; margin-top: 15px; margin-bottom: 8px; background: #f3f4f6; padding: 5px 10px; }
      .header { margin-bottom: 15px; padding-bottom: 10px; border-bottom: 2px solid #003366; }
      .info-row { display: flex; justify-content: space-between; font-size: 11px; color: #666; margin-top: 5px; }
      .risk-badge { padding: 3px 10px; border-radius: 3px; font-size: 11px; font-weight: bold; }
      .risk-high { background: #fecaca; color: #991b1b; }
      .risk-medium { background: #fef3c7; color: #92400e; }
      .risk-low { background: #d1fae5; color: #065f46; }
      .checkbox-item { display: flex; align-items: flex-start; gap: 10px; margin: 8px 0; padding: 8px; border: 1px solid #e5e7eb; border-radius: 4px; }
      .checkbox-item.safety { border-color: #fbbf24; background: #fffbeb; }
      .checkbox { width: 18px; height: 18px; border: 2px solid #333; border-radius: 3px; flex-shrink: 0; }
      .checkbox-content { flex: 1; font-size: 12px; }
      .checkbox-warning { color: #dc2626; font-size: 10px; margin-top: 3px; font-style: italic; }
      .ppe-section { display: flex; flex-wrap: wrap; gap: 10px; margin: 10px 0; }
      .ppe-check { display: flex; align-items: center; gap: 5px; padding: 5px 10px; border: 1px solid #e5e7eb; border-radius: 4px; font-size: 11px; }
      .sign-section { margin-top: 20px; padding-top: 15px; border-top: 2px solid #003366; }
      .sign-row { display: flex; justify-content: space-between; margin-top: 15px; }
      .sign-field { flex: 1; margin-right: 20px; }
      .sign-field:last-child { margin-right: 0; }
      .sign-label { font-size: 10px; color: #666; margin-bottom: 3px; }
      .sign-line { border-bottom: 1px solid #333; height: 25px; }
      @media print {
        body { padding: 10px; }
        .checkbox-item { break-inside: avoid; }
      }
    </style>
  `;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Checklist - ${sop.sopNumber}</title>
      ${styles}
    </head>
    <body>
      <div class="header">
        <h1>☐ ${content.title}</h1>
        <div class="info-row">
          <span>${sop.sopNumber} • Version ${sop.version}</span>
          <span class="risk-badge risk-${sop.riskTier.toLowerCase()}">${sop.riskTier} RISK</span>
        </div>
        <div class="info-row">
          <span>Date: _______________</span>
          <span>Technician: _______________</span>
        </div>
      </div>

      <h2>☐ PPE Verification</h2>
      <div class="ppe-section">
        ${content.ppe.filter(p => p.required).map(p => `
          <div class="ppe-check">
            <div class="checkbox"></div>
            <span>${p.item}</span>
          </div>
        `).join("")}
      </div>

      <h2>☐ Prerequisites Verified</h2>
      ${content.prerequisites.map(p => `
        <div class="checkbox-item">
          <div class="checkbox"></div>
          <div class="checkbox-content">
            <strong>${p.category}:</strong> ${p.item}
          </div>
        </div>
      `).join("")}

      <h2>☐ Procedure Steps</h2>
      ${content.steps.map(step => `
        <div class="checkbox-item ${step.isSafetyCheckpoint ? "safety" : ""}">
          <div class="checkbox"></div>
          <div class="checkbox-content">
            <strong>${step.number}.</strong> ${step.instruction}
            ${step.isSafetyCheckpoint ? `<div class="checkbox-warning">⚠️ SAFETY CHECKPOINT - Verify before proceeding</div>` : ""}
            ${step.warnings && step.warnings.length > 0 ? `<div class="checkbox-warning">⚠️ ${step.warnings[0]}</div>` : ""}
          </div>
        </div>
      `).join("")}

      <div class="sign-section">
        <h2>☐ Completion Sign-Off</h2>
        <div class="checkbox-item">
          <div class="checkbox"></div>
          <div class="checkbox-content">
            I confirm that all steps have been completed according to this SOP and all safety requirements have been met.
          </div>
        </div>
        <div class="sign-row">
          <div class="sign-field">
            <div class="sign-label">Technician Signature</div>
            <div class="sign-line"></div>
          </div>
          <div class="sign-field">
            <div class="sign-label">Date</div>
            <div class="sign-line"></div>
          </div>
          <div class="sign-field">
            <div class="sign-label">Time</div>
            <div class="sign-line"></div>
          </div>
        </div>
        <div class="sign-row">
          <div class="sign-field">
            <div class="sign-label">Supervisor Signature (if required)</div>
            <div class="sign-line"></div>
          </div>
          <div class="sign-field">
            <div class="sign-label">Date</div>
            <div class="sign-line"></div>
          </div>
        </div>
      </div>

      <div style="margin-top: 15px; font-size: 9px; color: #666; border-top: 1px solid #e5e7eb; padding-top: 10px;">
        ${sop.sopNumber} v${sop.version} | Printed: ${new Date().toLocaleDateString()} | Controlled Document
      </div>
    </body>
    </html>
  `;
}
