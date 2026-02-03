"use client";

import { useState, useEffect } from "react";
import { useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id, Doc } from "@/convex/_generated/dataModel";
import { useParams } from "next/navigation";
import { useChatContext } from "@/components/layout/chat-context";

// Type definitions for SOP content
interface SOPWarning {
  type: string;
  message: string;
  citationId?: string;
}

interface SOPPrerequisite {
  item: string;
  category: string;
}

interface SOPPPEItem {
  item: string;
  required: boolean;
  specification?: string;
}

interface SOPStep {
  number: number;
  instruction: string;
  warnings?: string[];
  citationIds?: string[];
  isSafetyCheckpoint: boolean;
  checkpoints?: string[];
  notes?: string[];
}

interface SOPEmergencyProcedure {
  condition: string;
  action: string;
}

interface SOPReference {
  id: string;
  type: string;
  source: string;
  section?: string;
  page?: number;
}

interface SOPReview {
  _id: string;
  stage: string;
  stageOrder: number;
  reviewerRole: string;
  reviewerId: string;
  reviewerName: string;
  reviewerEmail?: string;
  decision?: string;
  comments?: string;
  checklist?: Array<{ item: string; passed: boolean; comment?: string }>;
  assignedAt: number;
  dueAt?: number;
  completedAt?: number;
}

interface AIDecision {
  _id: string;
  agentName: string;
  decisionType: string;
  decision: string;
  rationale: string;
  confidence: number;
  createdAt: number;
  requiresHumanValidation: boolean;
}
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ArrowLeft,
  FileText,
  AlertTriangle,
  Shield,
  CheckCircle,
  Clock,
  User,
  Building2,
  Boxes,
  Download,
  Eye,
  Brain,
  Loader2,
  FileCheck,
  ClipboardList,
  ClipboardCheck,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function SOPDetailPage() {
  const params = useParams();
  const sopId = params.id as Id<"sops">;
  const [isExporting, setIsExporting] = useState(false);
  const { setContext, setSopContext } = useChatContext();

  const sop = useQuery(api.sops.getWithDetails, { id: sopId });
  const aiDecisions = useQuery(api.aiDecisionLogs.listBySop, { sopId, limit: 20 });
  const aiStats = useQuery(api.aiDecisionLogs.getStats, { sopId });
  const generateHTML = useAction(api.exports.generateHTML);

  // Set chat context when SOP loads
  useEffect(() => {
    if (sop) {
      setContext("sop");
      setSopContext({
        sop: {
          sopNumber: sop.sopNumber,
          version: sop.version,
          status: sop.status,
          riskTier: sop.riskTier,
          content: sop.content,
        },
        site: sop.site ? {
          name: sop.site.name,
          location: { city: sop.site.location.city, state: sop.site.location.state },
        } : undefined,
        asset: sop.asset ? {
          name: sop.asset.name,
          equipmentClass: sop.asset.equipmentClass,
          manufacturer: sop.asset.manufacturer,
          model: sop.asset.model,
        } : undefined,
        task: sop.task ? {
          name: sop.task.name,
          category: sop.task.category,
          description: sop.task.description,
        } : undefined,
      });
    }

    // Reset context when leaving page
    return () => {
      setContext("general");
      setSopContext(null);
    };
  }, [sop, setContext, setSopContext]);

  const handleExport = async (format: "full" | "jobaid" | "checklist") => {
    if (!sop) return;
    setIsExporting(true);
    try {
      const result = await generateHTML({ sopId, format });
      // Create blob and trigger download
      const blob = new Blob([result.html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${result.title.replace(/[^a-z0-9]/gi, "_")}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  if (sop === undefined) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (sop === null) {
    return (
      <div className="text-center py-12">
        <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h2 className="text-xl font-semibold mb-2">SOP Not Found</h2>
        <p className="text-muted-foreground mb-4">
          The requested SOP could not be found.
        </p>
        <Button asChild>
          <Link href="/sops">Back to SOPs</Link>
        </Button>
      </div>
    );
  }

  const statusColor = {
    draft: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    generating: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
    generation_failed: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    safety_review: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
    sme_review: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
    ehs_review: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
    approved: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
    published: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
    archived: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  };

  const riskColor = {
    HIGH: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    MEDIUM: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
    LOW: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/sops">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold">{sop.content.title || sop.sopNumber}</h1>
          <div className="flex items-center gap-3 mt-1">
            <p className="text-muted-foreground">{sop.sopNumber} • Version {sop.version}</p>
            <Badge className={cn("capitalize", statusColor[sop.status as keyof typeof statusColor])}>
              {sop.status.replace(/_/g, " ")}
            </Badge>
            <Badge className={cn(riskColor[sop.riskTier as keyof typeof riskColor])}>
              {sop.riskTier.charAt(0) + sop.riskTier.slice(1).toLowerCase()} Risk
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          {/* Review button - show if there's a pending review */}
          {sop.reviews && sop.reviews.length > 0 && (() => {
            const pendingReview = sop.reviews.find((r: SOPReview) => !r.decision);
            if (pendingReview) {
              return (
                <Button asChild>
                  <Link href={`/reviews/${pendingReview._id}`}>
                    <ClipboardCheck className="mr-2 h-4 w-4" />
                    Review SOP
                  </Link>
                </Button>
              );
            }
            return null;
          })()}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={isExporting}>
                {isExporting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport("full")}>
                <FileText className="mr-2 h-4 w-4" />
                Full SOP (HTML)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("jobaid")}>
                <FileCheck className="mr-2 h-4 w-4" />
                Job Aid (Compact)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("checklist")}>
                <ClipboardList className="mr-2 h-4 w-4" />
                Checklist (Printable)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Context cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Site
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{sop.site?.name}</p>
            <p className="text-sm text-muted-foreground">
              {sop.site?.location.city}, {sop.site?.location.state}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Boxes className="h-4 w-4" />
              Equipment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{sop.asset?.name}</p>
            <p className="text-sm text-muted-foreground">
              {sop.asset?.manufacturer} {sop.asset?.model}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Task
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{sop.task?.name}</p>
            <p className="text-sm text-muted-foreground capitalize">
              {sop.task?.category}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main content tabs */}
      <Tabs defaultValue="content" className="space-y-4">
        <TabsList>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
          <TabsTrigger value="ai-decisions">AI Decisions</TabsTrigger>
        </TabsList>

        {/* Content Tab */}
        <TabsContent value="content" className="space-y-6">
          {/* Purpose & Scope */}
          <Card>
            <CardHeader>
              <CardTitle>Purpose</CardTitle>
            </CardHeader>
            <CardContent>
              <p>{sop.content.purpose}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Scope</CardTitle>
            </CardHeader>
            <CardContent>
              <p>{sop.content.scope}</p>
            </CardContent>
          </Card>

          {/* Warnings */}
          {sop.content.warnings.length > 0 && (
            <Card className="border-yellow-200 dark:border-yellow-900">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-yellow-700 dark:text-yellow-400">
                  <AlertTriangle className="h-5 w-5" />
                  Warnings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {sop.content.warnings.map((warning: SOPWarning, index: number) => (
                  <div
                    key={index}
                    className={cn(
                      "p-3 rounded-lg",
                      warning.type === "danger" &&
                        "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
                      warning.type === "warning" &&
                        "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
                      warning.type === "caution" &&
                        "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300"
                    )}
                  >
                    <span className="font-medium uppercase text-xs">
                      {warning.type}:
                    </span>{" "}
                    {warning.message}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Prerequisites */}
          <Card>
            <CardHeader>
              <CardTitle>Prerequisites</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {sop.content.prerequisites.map((prereq: SOPPrerequisite, index: number) => (
                  <li key={index} className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {prereq.category}
                    </Badge>
                    {prereq.item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* PPE */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Personal Protective Equipment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {sop.content.ppe.map((item: SOPPPEItem, index: number) => (
                  <li key={index} className="flex items-center gap-2">
                    {item.required ? (
                      <Badge variant="destructive" className="text-xs">
                        Required
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        Optional
                      </Badge>
                    )}
                    {item.item}
                    {item.specification && (
                      <span className="text-sm text-muted-foreground">
                        ({item.specification})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Procedure Steps */}
          <Card>
            <CardHeader>
              <CardTitle>Procedure Steps</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-4">
                {sop.content.steps.map((step: SOPStep) => (
                  <li
                    key={step.number}
                    className={cn(
                      "flex gap-4 p-4 rounded-lg",
                      step.isSafetyCheckpoint
                        ? "bg-yellow-50 border border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800"
                        : "bg-muted/50"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium shrink-0",
                        step.isSafetyCheckpoint
                          ? "bg-yellow-500 text-white"
                          : "bg-primary text-primary-foreground"
                      )}
                    >
                      {step.number}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{step.instruction}</p>
                      {step.warnings && step.warnings.length > 0 && (
                        <div className="mt-2 text-sm text-yellow-700 dark:text-yellow-400">
                          {step.warnings.map((w: string, i: number) => (
                            <p key={i}>⚠️ {w}</p>
                          ))}
                        </div>
                      )}
                      {step.checkpoints && step.checkpoints.length > 0 && (
                        <div className="mt-2">
                          <p className="text-sm font-medium">Checkpoints:</p>
                          <ul className="text-sm text-muted-foreground">
                            {step.checkpoints.map((cp: string, i: number) => (
                              <li key={i} className="flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500" />
                                {cp}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {step.isSafetyCheckpoint && (
                        <Badge variant="outline" className="mt-2 text-yellow-700 border-yellow-300">
                          Safety Checkpoint
                        </Badge>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          {/* Emergency Procedures */}
          {sop.content.emergencyProcedures.length > 0 && (
            <Card className="border-red-200 dark:border-red-900">
              <CardHeader>
                <CardTitle className="text-red-700 dark:text-red-400">
                  Emergency Procedures
                </CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-4">
                  {sop.content.emergencyProcedures.map((proc: SOPEmergencyProcedure, index: number) => (
                    <div key={index}>
                      <dt className="font-medium text-red-700 dark:text-red-400">
                        IF: {proc.condition}
                      </dt>
                      <dd className="mt-1 pl-4 border-l-2 border-red-200 dark:border-red-800">
                        {proc.action}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}

          {/* References */}
          {sop.content.references && sop.content.references.length > 0 && (() => {
            // Deduplicate references by source + type
            const uniqueRefs = sop.content.references.reduce((acc: SOPReference[], ref: SOPReference) => {
              const key = `${ref.source}|${ref.type}`;
              if (!acc.some(r => `${r.source}|${r.type}` === key)) {
                acc.push(ref);
              }
              return acc;
            }, []);

            return (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    References
                  </CardTitle>
                  <CardDescription>
                    Source documents used in generating this SOP ({sop.content.references.length} citations from {uniqueRefs.length} source{uniqueRefs.length !== 1 ? 's' : ''})
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {uniqueRefs.map((ref: SOPReference, index: number) => (
                      <div key={ref.id || index} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                        <Badge variant="outline" className="capitalize shrink-0">
                          {ref.type.replace(/_/g, " ")}
                        </Badge>
                        <span className="font-medium">{ref.source}</span>
                        {ref.section && (
                          <span className="text-muted-foreground text-sm">— {ref.section}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </TabsContent>

        {/* Reviews Tab */}
        <TabsContent value="reviews">
          <Card>
            <CardHeader>
              <CardTitle>Review Workflow</CardTitle>
              <CardDescription>
                {sop.workflowTemplate === "safety_critical"
                  ? "Safety → SME → EHS approval required"
                  : sop.workflowTemplate === "standard"
                    ? "SME approval required"
                    : "Expedited review"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sop.reviews && sop.reviews.length > 0 ? (
                <div className="space-y-4">
                  {sop.reviews.map((review: SOPReview) => (
                    <div
                      key={review._id}
                      className="flex items-center justify-between p-4 rounded-lg border"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={cn(
                            "h-10 w-10 rounded-full flex items-center justify-center",
                            review.decision === "approved" ||
                              review.decision === "approved_with_edits"
                              ? "bg-green-100 text-green-700"
                              : review.decision === "rejected"
                                ? "bg-red-100 text-red-700"
                                : "bg-yellow-100 text-yellow-700"
                          )}
                        >
                          {review.decision ? (
                            <CheckCircle className="h-5 w-5" />
                          ) : (
                            <Clock className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium capitalize">
                            {review.stage.replace("_", " ")}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {review.reviewerName}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          review.decision === "approved"
                            ? "default"
                            : review.decision
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {review.decision?.replace("_", " ") || "Pending"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  No reviews yet
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI Decisions Tab */}
        <TabsContent value="ai-decisions">
          <div className="space-y-6">
            {/* Stats */}
            {aiStats && (
              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">
                      Total Decisions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{aiStats.totalDecisions}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">
                      Avg Confidence
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">
                      {Math.round(aiStats.averageConfidence * 100)}%
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">
                      Citations Used
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{aiStats.citationCount}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">
                      Needs Validation
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">
                      {aiStats.requiresValidationCount}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Decision list */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  AI Decision Log
                </CardTitle>
                <CardDescription>
                  Transparent record of all AI decisions made during generation
                </CardDescription>
              </CardHeader>
              <CardContent>
                {aiDecisions && aiDecisions.length > 0 ? (
                  <div className="space-y-4">
                    {aiDecisions.map((decision: AIDecision) => (
                      <div
                        key={decision._id}
                        className={cn(
                          "p-4 rounded-lg border",
                          decision.requiresHumanValidation &&
                            "border-l-4 border-l-yellow-500"
                        )}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{decision.agentName}</Badge>
                            <Badge variant="secondary">{decision.decisionType}</Badge>
                            {decision.requiresHumanValidation && (
                              <Badge variant="destructive">Needs Review</Badge>
                            )}
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {Math.round(decision.confidence * 100)}% confidence
                          </span>
                        </div>
                        <p className="font-medium">{decision.decision}</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {decision.rationale}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    No AI decisions recorded yet
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
