"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FileInput,
  Plus,
  Search,
  FileText,
  Building2,
  Boxes,
  Trash2,
  ArrowRight,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";
// Helper function to format relative time
function formatRelativeTime(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

type ReportStatus =
  | "uploaded"
  | "extracting_address"
  | "pending_site_verification"
  | "extracting_assets"
  | "pending_asset_review"
  | "completed"
  | "failed";

const STATUS_CONFIG: Record<
  ReportStatus,
  { label: string; color: string; icon: React.ReactNode }
> = {
  uploaded: {
    label: "Uploaded",
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
    icon: <FileText className="h-3 w-3" />,
  },
  extracting_address: {
    label: "Extracting Address",
    color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
    icon: <Loader2 className="h-3 w-3 animate-spin" />,
  },
  pending_site_verification: {
    label: "Verify Site",
    color: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
    icon: <Building2 className="h-3 w-3" />,
  },
  extracting_assets: {
    label: "Extracting Assets",
    color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
    icon: <Loader2 className="h-3 w-3 animate-spin" />,
  },
  pending_asset_review: {
    label: "Review Assets",
    color: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
    icon: <Boxes className="h-3 w-3" />,
  },
  completed: {
    label: "Completed",
    color: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
    icon: <CheckCircle className="h-3 w-3" />,
  },
  failed: {
    label: "Failed",
    color: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    icon: <XCircle className="h-3 w-3" />,
  },
};

export default function IngestReportsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [deleteId, setDeleteId] = useState<Id<"ingestReports"> | null>(null);

  const reports = useQuery(api.ingestReports.list, {
    status: statusFilter !== "all" ? statusFilter : undefined,
  });

  const removeReport = useMutation(api.ingestReports.remove);

  const filteredReports = reports?.filter((report) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        report.name.toLowerCase().includes(query) ||
        report.fileName.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const handleDelete = async () => {
    if (deleteId) {
      await removeReport({ id: deleteId });
      setDeleteId(null);
    }
  };

  const getResumeLink = (report: NonNullable<typeof reports>[0]) => {
    switch (report.status) {
      case "pending_site_verification":
        return `/ingest/new?reportId=${report._id}&step=2`;
      case "pending_asset_review":
        return `/ingest/new?reportId=${report._id}&step=3`;
      case "completed":
        return `/ingest/new?reportId=${report._id}&step=4`;
      default:
        return `/ingest/new?reportId=${report._id}`;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ingest Reports</h1>
          <p className="text-muted-foreground">
            Upload utility reports to automatically create sites and assets
          </p>
        </div>
        <Button asChild>
          <Link href="/ingest/new">
            <Plus className="mr-2 h-4 w-4" />
            New Ingest
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search reports..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending_site_verification">
                  Pending Site Verification
                </SelectItem>
                <SelectItem value="pending_asset_review">
                  Pending Asset Review
                </SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Reports List */}
      {reports === undefined ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : filteredReports && filteredReports.length > 0 ? (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const statusConfig = STATUS_CONFIG[report.status as ReportStatus];

            return (
              <Card key={report._id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="rounded-lg bg-muted p-3">
                        <FileInput className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-semibold">{report.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {report.fileName} • {(report.fileSize / 1024 / 1024).toFixed(2)} MB
                        </p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>
                            {formatRelativeTime(report.createdAt)}
                          </span>
                          {report.progress && (
                            <>
                              <span>•</span>
                              <span>
                                {report.progress.assetsExtracted} assets extracted
                              </span>
                            </>
                          )}
                        </div>
                        {report.processingError && (
                          <p className="text-sm text-red-600 dark:text-red-400">
                            Error: {report.processingError}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={statusConfig.color}>
                        {statusConfig.icon}
                        <span className="ml-1">{statusConfig.label}</span>
                      </Badge>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={getResumeLink(report)}>
                            {report.status === "completed" ? "View" : "Continue"}
                            <ArrowRight className="ml-2 h-3 w-3" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteId(report._id)}
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </div>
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
            <FileInput className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="mb-2 text-lg font-medium">No Ingest Reports</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Upload a utility report PDF to automatically extract sites and assets
            </p>
            <Button asChild>
              <Link href="/ingest/new">
                <Plus className="mr-2 h-4 w-4" />
                Start New Ingest
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Ingest Report</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the report and all extracted data. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
