"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Shield,
  Users,
  Clipboard,
  AlertTriangle,
  Clock,
  ArrowRight,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PendingReview {
  _id: Id<"reviews">;
  stage: string;
  stageOrder: number;
  reviewerRole: string;
  reviewerId: string;
  reviewerName: string;
  assignedAt: number;
  dueAt?: number;
  sop: {
    sopNumber: string;
    title: string;
    riskTier: string;
    status: string;
  } | null;
}

export default function ReviewsPage() {
  const [stageFilter, setStageFilter] = useState<string>("all");

  const pendingReviews = useQuery(api.reviews.listPending, {
    stage: stageFilter !== "all" ? stageFilter : undefined,
  });
  const reviewCounts = useQuery(api.reviews.countPending);

  const stageConfig = {
    safety_review: {
      icon: Shield,
      label: "Safety Review",
      color: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    },
    sme_review: {
      icon: Users,
      label: "SME Review",
      color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
    },
    ehs_review: {
      icon: Clipboard,
      label: "EHS Review",
      color: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
    },
  };

  const riskColor = {
    HIGH: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    MEDIUM: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
    LOW: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const isOverdue = (dueAt?: number) => {
    if (!dueAt) return false;
    return Date.now() > dueAt;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reviews</h1>
          <p className="text-muted-foreground">
            Manage SOP reviews and approvals
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card
          className={cn(
            "cursor-pointer transition-all hover:border-primary/50",
            stageFilter === "safety_review" && "border-red-500"
          )}
          onClick={() =>
            setStageFilter(stageFilter === "safety_review" ? "all" : "safety_review")
          }
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Safety Reviews</CardTitle>
            <Shield className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            {reviewCounts === undefined ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {reviewCounts.safety_review}
                </div>
                <p className="text-xs text-muted-foreground">Pending approval</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card
          className={cn(
            "cursor-pointer transition-all hover:border-primary/50",
            stageFilter === "sme_review" && "border-blue-500"
          )}
          onClick={() =>
            setStageFilter(stageFilter === "sme_review" ? "all" : "sme_review")
          }
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">SME Reviews</CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            {reviewCounts === undefined ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {reviewCounts.sme_review}
                </div>
                <p className="text-xs text-muted-foreground">Pending approval</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card
          className={cn(
            "cursor-pointer transition-all hover:border-primary/50",
            stageFilter === "ehs_review" && "border-purple-500"
          )}
          onClick={() =>
            setStageFilter(stageFilter === "ehs_review" ? "all" : "ehs_review")
          }
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">EHS Reviews</CardTitle>
            <Clipboard className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            {reviewCounts === undefined ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {reviewCounts.ehs_review}
                </div>
                <p className="text-xs text-muted-foreground">Pending approval</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-[200px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Filter by stage" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stages</SelectItem>
                <SelectItem value="safety_review">Safety Review</SelectItem>
                <SelectItem value="sme_review">SME Review</SelectItem>
                <SelectItem value="ehs_review">EHS Review</SelectItem>
              </SelectContent>
            </Select>
            {stageFilter !== "all" && (
              <Button variant="ghost" size="sm" onClick={() => setStageFilter("all")}>
                Clear filter
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Review List */}
      {pendingReviews === undefined ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : pendingReviews.length > 0 ? (
        <div className="space-y-4">
          {pendingReviews.map((review: PendingReview) => {
            // Skip reviews without SOP data (shouldn't happen after query filter)
            if (!review.sop) return null;

            const stage = stageConfig[review.stage as keyof typeof stageConfig];
            const StageIcon = stage?.icon || Shield;

            return (
              <Card
                key={review._id}
                className="hover:bg-muted/50 transition-colors"
              >
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div
                        className={cn(
                          "h-12 w-12 rounded-lg flex items-center justify-center",
                          stage?.color || "bg-gray-100"
                        )}
                      >
                        <StageIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <Link
                          href={`/reviews/${review._id}`}
                          className="font-medium hover:underline"
                        >
                          {review.sop.title}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {review.sop.sopNumber} • {stage?.label}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">
                            Assigned: {formatDate(review.assignedAt)}
                          </span>
                          {review.dueAt && (
                            <span
                              className={cn(
                                "text-xs",
                                isOverdue(review.dueAt)
                                  ? "text-red-500"
                                  : "text-muted-foreground"
                              )}
                            >
                              {isOverdue(review.dueAt) ? "Overdue" : `Due: ${formatDate(review.dueAt)}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge
                        className={cn(
                          riskColor[review.sop.riskTier as keyof typeof riskColor]
                        )}
                      >
                        {review.sop.riskTier === "HIGH" && (
                          <AlertTriangle className="mr-1 h-3 w-3" />
                        )}
                        {review.sop.riskTier}
                      </Badge>
                      {review.reviewerId === "pending_assignment" && (
                        <Badge variant="outline">
                          <Clock className="mr-1 h-3 w-3" />
                          Needs Assignment
                        </Badge>
                      )}
                      <Button variant="default" size="sm" asChild>
                        <Link href={`/reviews/${review._id}`}>
                          Review
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Shield className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">No Pending Reviews</h3>
            <p className="text-muted-foreground">
              {stageFilter !== "all"
                ? `No ${stageConfig[stageFilter as keyof typeof stageConfig]?.label || stageFilter} reviews pending`
                : "All reviews have been completed"}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
