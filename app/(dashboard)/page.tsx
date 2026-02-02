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
import {
  Building2,
  Boxes,
  FileText,
  Plus,
  ArrowRight,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Globe,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { GlobeContainer } from "@/components/globe";

export default function DashboardPage() {
  const sites = useQuery(api.sites.list, {});
  const sops = useQuery(api.sops.list, { limit: 5 });

  // Calculate stats
  const siteCount = sites?.length || 0;
  const sopCount = sops?.items?.length || 0;
  const pendingReviews = sops?.items?.filter(
    (s: Doc<"sops">) => s.status.includes("review")
  ).length || 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            AI-powered SOP generation and management
          </p>
        </div>
        <Button asChild>
          <Link href="/sops/generate">
            <Plus className="mr-2 h-4 w-4" />
            Generate SOP
          </Link>
        </Button>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sites</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {sites === undefined ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{siteCount}</div>
                <p className="text-xs text-muted-foreground">
                  Active operational sites
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total SOPs</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {sops === undefined ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{sopCount}</div>
                <p className="text-xs text-muted-foreground">
                  Standard operating procedures
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {sops === undefined ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{pendingReviews}</div>
                <p className="text-xs text-muted-foreground">
                  Awaiting approval
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Generation Time</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">&lt; 60s</div>
            <p className="text-xs text-muted-foreground">
              Average draft generation
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Globe Visualization */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Site Locations
          </CardTitle>
          <CardDescription>
            Interactive view of operational sites - click a marker to view site details
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 pb-4 px-4">
          <GlobeContainer height={400} />
        </CardContent>
      </Card>

      {/* Quick actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover:border-primary/50 transition-colors">
          <Link href="/sops/generate">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Generate New SOP
              </CardTitle>
              <CardDescription>
                Use the AI wizard to create a new standard operating procedure
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">
                Start Wizard <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:border-primary/50 transition-colors">
          <Link href="/assets">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Boxes className="h-5 w-5 text-primary" />
                Manage Assets
              </CardTitle>
              <CardDescription>
                View and manage equipment across all sites
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">
                View Assets <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:border-primary/50 transition-colors">
          <Link href="/batch">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Batch Generation
              </CardTitle>
              <CardDescription>
                Generate multiple SOPs with capacity planning
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">
                Start Batch <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Link>
        </Card>
      </div>

      {/* Recent SOPs */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent SOPs</CardTitle>
              <CardDescription>
                Latest generated standard operating procedures
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/sops">View All</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {sops === undefined ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : sops.items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No SOPs generated yet</p>
              <Button variant="link" asChild className="mt-2">
                <Link href="/sops/generate">Generate your first SOP</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {sops.items.map((sop: Doc<"sops">) => (
                <div
                  key={sop._id}
                  className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                        sop.riskTier === "HIGH"
                          ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                          : sop.riskTier === "MEDIUM"
                            ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                            : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      }`}
                    >
                      {sop.riskTier === "HIGH" ? (
                        <AlertTriangle className="h-5 w-5" />
                      ) : (
                        <FileText className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{sop.content.title || sop.sopNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        {sop.sopNumber}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge
                      variant={
                        sop.status === "published"
                          ? "default"
                          : sop.status === "approved"
                            ? "secondary"
                            : sop.status.includes("review")
                              ? "outline"
                              : "destructive"
                      }
                    >
                      {sop.status.replace("_", " ")}
                    </Badge>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/sops/${sop._id}`}>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
