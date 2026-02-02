"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useParams, useRouter } from "next/navigation";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  Shield,
  Users,
  Clipboard,
  AlertTriangle,
  CheckCircle,
  XCircle,
  FileText,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Review checklists by stage
const CHECKLISTS = {
  safety_review: [
    { item: "All hazard warnings are clearly identified", category: "safety" },
    { item: "PPE requirements are complete and appropriate", category: "safety" },
    { item: "Emergency procedures are adequate", category: "safety" },
    { item: "Lockout/Tagout steps are correct (if applicable)", category: "safety" },
    { item: "Risk tier classification is appropriate", category: "classification" },
    { item: "Regulatory citations are accurate", category: "compliance" },
    { item: "Step sequence is safe and logical", category: "procedure" },
  ],
  sme_review: [
    { item: "Technical accuracy of procedures verified", category: "technical" },
    { item: "Equipment specifications are correct", category: "technical" },
    { item: "OEM recommendations followed appropriately", category: "technical" },
    { item: "Tools and materials list is complete", category: "resources" },
    { item: "Procedure steps are clear and actionable", category: "clarity" },
    { item: "Prerequisites accurately reflect field requirements", category: "requirements" },
  ],
  ehs_review: [
    { item: "Environmental compliance requirements met", category: "environmental" },
    { item: "OSHA requirements properly addressed", category: "regulatory" },
    { item: "Documentation meets regulatory standards", category: "documentation" },
    { item: "Training requirements clearly stated", category: "training" },
    { item: "Incident reporting procedures included", category: "reporting" },
    { item: "Overall SOP meets EHS department standards", category: "standards" },
  ],
};

type Decision = "approved" | "approved_with_edits" | "major_revision" | "rejected";

export default function ReviewDetailPage() {
  const params = useParams();
  const router = useRouter();
  const reviewId = params.id as Id<"reviews">;

  const [checklistState, setChecklistState] = useState<
    Record<string, { passed: boolean; comment: string }>
  >({});
  const [comments, setComments] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    decision: Decision | null;
  }>({ open: false, decision: null });

  const review = useQuery(api.reviews.getWithSop, { id: reviewId });
  const submitReview = useMutation(api.reviews.submit);

  if (review === undefined) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!review) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold mb-2">Review Not Found</h2>
          <p className="text-muted-foreground mb-4">
            The review you're looking for doesn't exist.
          </p>
          <Button asChild>
            <Link href="/reviews">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Reviews
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const checklist = CHECKLISTS[review.stage as keyof typeof CHECKLISTS] || [];
  const stageLabels: Record<string, string> = {
    safety_review: "Safety Review",
    sme_review: "SME Review",
    ehs_review: "EHS Review",
  };

  const stageIcons: Record<string, typeof Shield> = {
    safety_review: Shield,
    sme_review: Users,
    ehs_review: Clipboard,
  };

  const StageIcon = stageIcons[review.stage] || Shield;

  const handleChecklistChange = (item: string, passed: boolean) => {
    setChecklistState((prev) => ({
      ...prev,
      [item]: { ...prev[item], passed, comment: prev[item]?.comment || "" },
    }));
  };

  const handleChecklistComment = (item: string, comment: string) => {
    setChecklistState((prev) => ({
      ...prev,
      [item]: { ...prev[item], passed: prev[item]?.passed || false, comment },
    }));
  };

  const getChecklistData = () => {
    return checklist.map((c) => ({
      item: c.item,
      passed: checklistState[c.item]?.passed || false,
      comment: checklistState[c.item]?.comment || undefined,
    }));
  };

  const allChecklistItemsReviewed = () => {
    return checklist.every((c) => checklistState[c.item]?.passed !== undefined);
  };

  const handleSubmit = async (decision: Decision) => {
    setIsSubmitting(true);
    try {
      await submitReview({
        id: reviewId,
        decision,
        checklist: getChecklistData(),
        comments: comments || undefined,
      });
      router.push("/reviews");
    } catch (error) {
      console.error("Failed to submit review:", error);
      alert("Failed to submit review. Please try again.");
    } finally {
      setIsSubmitting(false);
      setConfirmDialog({ open: false, decision: null });
    }
  };

  const decisionDescriptions: Record<Decision, string> = {
    approved: "Approve this SOP as-is and move to the next review stage.",
    approved_with_edits:
      "Approve with minor edits that don't require re-review.",
    major_revision:
      "Return to author for significant revisions. SOP will go back to draft status.",
    rejected: "Reject this SOP. It will be archived and not published.",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/reviews">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {stageLabels[review.stage] || review.stage}
          </h1>
          <p className="text-muted-foreground">
            {review.sop.sopNumber} - {review.sop.content?.title || "Untitled"}
          </p>
        </div>
        <Badge
          className={cn(
            review.sop.riskTier === "HIGH"
              ? "bg-red-100 text-red-700"
              : review.sop.riskTier === "MEDIUM"
                ? "bg-yellow-100 text-yellow-700"
                : "bg-green-100 text-green-700"
          )}
        >
          {review.sop.riskTier === "HIGH" && (
            <AlertTriangle className="mr-1 h-3 w-3" />
          )}
          {review.sop.riskTier} Risk
        </Badge>
      </div>

      {/* Already submitted notice */}
      {review.decision && (
        <Card className="border-green-200 bg-green-50 dark:bg-green-900/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div>
                <h3 className="font-medium">Review Completed</h3>
                <p className="text-sm text-muted-foreground">
                  This review was submitted with decision:{" "}
                  <span className="font-medium capitalize">
                    {review.decision.replace("_", " ")}
                  </span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* SOP Content */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                SOP Content
              </CardTitle>
              <CardDescription>
                Review the following SOP content carefully
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="overview">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="steps">Steps</TabsTrigger>
                  <TabsTrigger value="safety">Safety</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4 mt-4">
                  <div>
                    <h4 className="font-medium mb-1">Purpose</h4>
                    <p className="text-sm text-muted-foreground">
                      {review.sop.content?.purpose || "No purpose specified"}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">Scope</h4>
                    <p className="text-sm text-muted-foreground">
                      {review.sop.content?.scope || "No scope specified"}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Prerequisites</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {review.sop.content?.prerequisites?.map(
                        (p: { item: string; category: string }, i: number) => (
                          <li key={i} className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {p.category}
                            </Badge>
                            {p.item}
                          </li>
                        )
                      ) || <li>No prerequisites specified</li>}
                    </ul>
                  </div>
                </TabsContent>

                <TabsContent value="steps" className="mt-4">
                  <div className="space-y-4">
                    {review.sop.content?.steps?.map(
                      (step: {
                        number: number;
                        instruction: string;
                        isSafetyCheckpoint: boolean;
                        warnings?: string[];
                        notes?: string[];
                      }) => (
                        <div
                          key={step.number}
                          className={cn(
                            "p-4 rounded-lg border",
                            step.isSafetyCheckpoint && "border-yellow-300 bg-yellow-50 dark:bg-yellow-900/10"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={cn(
                                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium",
                                step.isSafetyCheckpoint
                                  ? "bg-yellow-500 text-white"
                                  : "bg-primary text-primary-foreground"
                              )}
                            >
                              {step.number}
                            </span>
                            <div className="flex-1">
                              <p className="text-sm">{step.instruction}</p>
                              {step.warnings && step.warnings.length > 0 && (
                                <div className="mt-2 space-y-1">
                                  {step.warnings.map((w: string, i: number) => (
                                    <p
                                      key={i}
                                      className="text-xs text-yellow-600 flex items-center gap-1"
                                    >
                                      <AlertTriangle className="h-3 w-3" />
                                      {w}
                                    </p>
                                  ))}
                                </div>
                              )}
                              {step.notes && step.notes.length > 0 && (
                                <div className="mt-2 space-y-1">
                                  {step.notes.map((n: string, i: number) => (
                                    <p
                                      key={i}
                                      className="text-xs text-muted-foreground italic"
                                    >
                                      Note: {n}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    ) || (
                      <p className="text-muted-foreground">No steps defined</p>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="safety" className="space-y-4 mt-4">
                  <div>
                    <h4 className="font-medium mb-2">PPE Requirements</h4>
                    <div className="flex flex-wrap gap-2">
                      {review.sop.content?.ppe?.map(
                        (item: { item: string; required: boolean }, i: number) => (
                          <Badge
                            key={i}
                            variant={item.required ? "default" : "outline"}
                          >
                            {item.item}
                            {item.required && " *"}
                          </Badge>
                        )
                      ) || <span className="text-muted-foreground">None specified</span>}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Warnings</h4>
                    <div className="space-y-2">
                      {review.sop.content?.warnings?.map(
                        (w: { type: string; message: string }, i: number) => (
                          <div
                            key={i}
                            className={cn(
                              "p-3 rounded-lg text-sm",
                              w.type === "danger"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : w.type === "warning"
                                  ? "bg-yellow-50 text-yellow-700 border border-yellow-200"
                                  : "bg-blue-50 text-blue-700 border border-blue-200"
                            )}
                          >
                            <span className="font-medium uppercase text-xs">
                              {w.type}:
                            </span>{" "}
                            {w.message}
                          </div>
                        )
                      ) || (
                        <p className="text-muted-foreground">No warnings specified</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Emergency Procedures</h4>
                    <div className="space-y-2">
                      {review.sop.content?.emergencyProcedures?.map(
                        (p: { condition: string; action: string }, i: number) => (
                          <div key={i} className="p-3 rounded-lg bg-muted/50">
                            <p className="text-sm font-medium">{p.condition}</p>
                            <p className="text-sm text-muted-foreground">
                              {p.action}
                            </p>
                          </div>
                        )
                      ) || (
                        <p className="text-muted-foreground">
                          No emergency procedures specified
                        </p>
                      )}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="mt-6 pt-4 border-t">
                <Button variant="outline" asChild>
                  <Link href={`/sops/${review.sopId}`} target="_blank">
                    <FileText className="mr-2 h-4 w-4" />
                    View Full SOP
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Review Form */}
        <div className="space-y-6">
          {/* Checklist */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <StageIcon className="h-5 w-5" />
                Review Checklist
              </CardTitle>
              <CardDescription>
                Verify each item before submitting your review
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {checklist.map((item, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id={`check-${index}`}
                        checked={checklistState[item.item]?.passed || false}
                        onCheckedChange={(checked) =>
                          handleChecklistChange(item.item, checked as boolean)
                        }
                        disabled={!!review.decision}
                      />
                      <Label
                        htmlFor={`check-${index}`}
                        className="text-sm leading-tight cursor-pointer"
                      >
                        {item.item}
                      </Label>
                    </div>
                    {checklistState[item.item]?.passed === false && (
                      <Textarea
                        placeholder="Add a comment about this issue..."
                        value={checklistState[item.item]?.comment || ""}
                        onChange={(e) =>
                          handleChecklistComment(item.item, e.target.value)
                        }
                        className="text-sm"
                        rows={2}
                        disabled={!!review.decision}
                      />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Comments */}
          <Card>
            <CardHeader>
              <CardTitle>Comments</CardTitle>
              <CardDescription>
                Add any additional feedback or notes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Enter your comments here..."
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                rows={4}
                disabled={!!review.decision}
              />
            </CardContent>
          </Card>

          {/* Decision Buttons */}
          {!review.decision && (
            <Card>
              <CardHeader>
                <CardTitle>Decision</CardTitle>
                <CardDescription>
                  Submit your review decision
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  className="w-full bg-green-600 hover:bg-green-700"
                  onClick={() =>
                    setConfirmDialog({ open: true, decision: "approved" })
                  }
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Approve
                </Button>
                <Button
                  variant="outline"
                  className="w-full border-green-300 text-green-700 hover:bg-green-50"
                  onClick={() =>
                    setConfirmDialog({
                      open: true,
                      decision: "approved_with_edits",
                    })
                  }
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Approve with Edits
                </Button>
                <Button
                  variant="outline"
                  className="w-full border-yellow-300 text-yellow-700 hover:bg-yellow-50"
                  onClick={() =>
                    setConfirmDialog({ open: true, decision: "major_revision" })
                  }
                >
                  <AlertTriangle className="mr-2 h-4 w-4" />
                  Request Major Revision
                </Button>
                <Button
                  variant="outline"
                  className="w-full border-red-300 text-red-700 hover:bg-red-50"
                  onClick={() =>
                    setConfirmDialog({ open: true, decision: "rejected" })
                  }
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Reject
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      <Dialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ open, decision: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Confirm{" "}
              {confirmDialog.decision?.replace("_", " ").replace(/^\w/, (c) =>
                c.toUpperCase()
              )}
            </DialogTitle>
            <DialogDescription>
              {confirmDialog.decision &&
                decisionDescriptions[confirmDialog.decision]}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {!allChecklistItemsReviewed() && (
              <p className="text-sm text-yellow-600 mb-4">
                <AlertTriangle className="inline h-4 w-4 mr-1" />
                Not all checklist items have been reviewed. Are you sure you
                want to proceed?
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              This action cannot be undone. The SOP author will be notified of
              your decision.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDialog({ open: false, decision: null })}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                confirmDialog.decision && handleSubmit(confirmDialog.decision)
              }
              disabled={isSubmitting}
              className={cn(
                confirmDialog.decision === "approved" && "bg-green-600",
                confirmDialog.decision === "approved_with_edits" &&
                  "bg-green-600",
                confirmDialog.decision === "rejected" && "bg-red-600"
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Confirm"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
