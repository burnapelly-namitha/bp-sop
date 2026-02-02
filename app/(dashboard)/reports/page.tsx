"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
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
  BarChart3,
  Building2,
  Boxes,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp,
  Download,
  Calendar,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function ReportsPage() {
  const sites = useQuery(api.sites.list, {});
  const assets = useQuery(api.assets.list, {});
  const sopsData = useQuery(api.sops.list, {});
  const sops = sopsData?.items;

  // Calculate metrics
  const totalSites = sites?.length || 0;
  const totalAssets = assets?.length || 0;
  const totalSOPs = sops?.length || 0;

  const assetsByStatus = {
    operational: assets?.filter((a) => a.status === "operational").length || 0,
    warning: assets?.filter((a) => a.status === "warning").length || 0,
    critical: assets?.filter((a) => a.status === "critical").length || 0,
    offline: assets?.filter((a) => a.status === "offline").length || 0,
  };

  const sopsByStatus = {
    published: sops?.filter((s) => s.status === "published").length || 0,
    approved: sops?.filter((s) => s.status === "approved").length || 0,
    draft: sops?.filter((s) => s.status === "draft").length || 0,
    inReview: sops?.filter((s) =>
      ["safety_review", "sme_review", "ehs_review"].includes(s.status)
    ).length || 0,
  };

  const assetHealthScore = totalAssets > 0
    ? Math.round((assetsByStatus.operational / totalAssets) * 100)
    : 0;

  const sopComplianceScore = totalSOPs > 0
    ? Math.round(((sopsByStatus.published + sopsByStatus.approved) / totalSOPs) * 100)
    : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground">
            Analytics and insights across your operations
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Calendar className="mr-2 h-4 w-4" />
            Date Range
          </Button>
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sites</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSites}</div>
            <p className="text-xs text-muted-foreground">
              {sites?.filter((s) => s.status === "active").length || 0} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Assets</CardTitle>
            <Boxes className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalAssets}</div>
            <p className="text-xs text-muted-foreground">
              across {totalSites} sites
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total SOPs</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSOPs}</div>
            <p className="text-xs text-muted-foreground">
              {sopsByStatus.published} published
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Asset Health</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{assetHealthScore}%</div>
            <Progress value={assetHealthScore} className="mt-2 h-1" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Asset Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Boxes className="h-5 w-5" />
              Asset Status Distribution
            </CardTitle>
            <CardDescription>
              Current operational status of all assets
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-sm">Operational</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{assetsByStatus.operational}</span>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    {totalAssets > 0 ? Math.round((assetsByStatus.operational / totalAssets) * 100) : 0}%
                  </Badge>
                </div>
              </div>
              <Progress
                value={totalAssets > 0 ? (assetsByStatus.operational / totalAssets) * 100 : 0}
                className="h-2 bg-green-100 [&>div]:bg-green-600"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-600" />
                  <span className="text-sm">Warning</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{assetsByStatus.warning}</span>
                  <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                    {totalAssets > 0 ? Math.round((assetsByStatus.warning / totalAssets) * 100) : 0}%
                  </Badge>
                </div>
              </div>
              <Progress
                value={totalAssets > 0 ? (assetsByStatus.warning / totalAssets) * 100 : 0}
                className="h-2 bg-yellow-100 [&>div]:bg-yellow-600"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <span className="text-sm">Critical</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{assetsByStatus.critical}</span>
                  <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                    {totalAssets > 0 ? Math.round((assetsByStatus.critical / totalAssets) * 100) : 0}%
                  </Badge>
                </div>
              </div>
              <Progress
                value={totalAssets > 0 ? (assetsByStatus.critical / totalAssets) * 100 : 0}
                className="h-2 bg-red-100 [&>div]:bg-red-600"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-600" />
                  <span className="text-sm">Offline</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{assetsByStatus.offline}</span>
                  <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
                    {totalAssets > 0 ? Math.round((assetsByStatus.offline / totalAssets) * 100) : 0}%
                  </Badge>
                </div>
              </div>
              <Progress
                value={totalAssets > 0 ? (assetsByStatus.offline / totalAssets) * 100 : 0}
                className="h-2 bg-gray-100 [&>div]:bg-gray-600"
              />
            </div>
          </CardContent>
        </Card>

        {/* SOP Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              SOP Compliance Status
            </CardTitle>
            <CardDescription>
              Current status of all standard operating procedures
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
              <div>
                <p className="text-sm text-muted-foreground">Compliance Score</p>
                <p className="text-3xl font-bold">{sopComplianceScore}%</p>
              </div>
              <div className="h-16 w-16 rounded-full border-4 border-primary flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8 text-primary" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-lg border">
                <p className="text-2xl font-bold text-green-600">{sopsByStatus.published}</p>
                <p className="text-sm text-muted-foreground">Published</p>
              </div>
              <div className="p-3 rounded-lg border">
                <p className="text-2xl font-bold text-blue-600">{sopsByStatus.approved}</p>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
              <div className="p-3 rounded-lg border">
                <p className="text-2xl font-bold text-yellow-600">{sopsByStatus.inReview}</p>
                <p className="text-sm text-muted-foreground">In Review</p>
              </div>
              <div className="p-3 rounded-lg border">
                <p className="text-2xl font-bold text-gray-600">{sopsByStatus.draft}</p>
                <p className="text-sm text-muted-foreground">Draft</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sites by Region */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Sites by State
            </CardTitle>
            <CardDescription>
              Geographic distribution of operational sites
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sites && sites.length > 0 ? (
              <div className="space-y-3">
                {Object.entries(
                  sites.reduce((acc, site) => {
                    const state = site.location.state;
                    acc[state] = (acc[state] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>)
                )
                  .sort(([, a], [, b]) => b - a)
                  .map(([state, count]) => (
                    <div key={state} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{state}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-32 h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${(count / totalSites) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-8 text-right">
                          {count}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No sites data</p>
            )}
          </CardContent>
        </Card>

        {/* Equipment Classes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Assets by Equipment Class
            </CardTitle>
            <CardDescription>
              Distribution of asset types across operations
            </CardDescription>
          </CardHeader>
          <CardContent>
            {assets && assets.length > 0 ? (
              <div className="space-y-3">
                {Object.entries(
                  assets.reduce((acc, asset) => {
                    const ec = asset.equipmentClass;
                    acc[ec] = (acc[ec] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>)
                )
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 6)
                  .map(([ec, count]) => (
                    <div key={ec} className="flex items-center justify-between">
                      <span className="text-sm font-medium capitalize">
                        {ec.replace(/_/g, " ")}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="w-32 h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${(count / totalAssets) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-8 text-right">
                          {count}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No assets data</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
