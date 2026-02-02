"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FileText,
  Plus,
  Search,
  ArrowRight,
  AlertTriangle,
  Filter,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function SOPsPage() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const sops = useQuery(api.sops.list, { limit: 50 });

  // Filter SOPs
  const filteredSOPs = sops?.items?.filter((sop: Doc<"sops">) => {
    if (statusFilter !== "all" && sop.status !== statusFilter) return false;
    if (riskFilter !== "all" && sop.riskTier !== riskFilter) return false;
    if (
      searchQuery &&
      !sop.sopNumber.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !sop.content.title.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">SOPs</h1>
          <p className="text-muted-foreground">
            Manage standard operating procedures
          </p>
        </div>
        <Button asChild>
          <Link href="/sops/generate">
            <Plus className="mr-2 h-4 w-4" />
            Generate SOP
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search SOPs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="safety_review">Safety Review</SelectItem>
                <SelectItem value="sme_review">SME Review</SelectItem>
                <SelectItem value="ehs_review">EHS Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
            <Select value={riskFilter} onValueChange={setRiskFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Risk Tier" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Risk Tiers</SelectItem>
                <SelectItem value="HIGH">High Risk</SelectItem>
                <SelectItem value="MEDIUM">Medium Risk</SelectItem>
                <SelectItem value="LOW">Low Risk</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* SOP List */}
      {sops === undefined ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : filteredSOPs && filteredSOPs.length > 0 ? (
        <div className="space-y-4">
          {filteredSOPs.map((sop: Doc<"sops">) => (
            <Card key={sop._id} className="hover:bg-muted/50 transition-colors">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        "h-12 w-12 rounded-lg flex items-center justify-center",
                        sop.riskTier === "HIGH"
                          ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                          : sop.riskTier === "MEDIUM"
                            ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                            : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      )}
                    >
                      {sop.riskTier === "HIGH" ? (
                        <AlertTriangle className="h-6 w-6" />
                      ) : (
                        <FileText className="h-6 w-6" />
                      )}
                    </div>
                    <div>
                      <Link
                        href={`/sops/${sop._id}`}
                        className="font-medium hover:underline"
                      >
                        {sop.content.title || sop.sopNumber}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {sop.sopNumber} • Version {sop.version}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge
                      className={cn(
                        riskColor[sop.riskTier as keyof typeof riskColor]
                      )}
                    >
                      {sop.riskTier}
                    </Badge>
                    <Badge
                      className={cn(
                        statusColor[sop.status as keyof typeof statusColor]
                      )}
                    >
                      {sop.status.replace("_", " ")}
                    </Badge>
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/sops/${sop._id}`}>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">No SOPs Found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery || statusFilter !== "all" || riskFilter !== "all"
                ? "No SOPs match your filters"
                : "Get started by generating your first SOP"}
            </p>
            <Button asChild>
              <Link href="/sops/generate">
                <Plus className="mr-2 h-4 w-4" />
                Generate SOP
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
