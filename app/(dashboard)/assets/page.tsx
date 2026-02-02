"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useSearchParams } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { Doc, Id } from "@/convex/_generated/dataModel";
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
  Boxes,
  Building2,
  Plus,
  Settings,
  Trash2,
  Loader2,
  Activity,
  Clock,
  AlertTriangle,
  Gauge,
  Thermometer,
  Filter,
  X,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AssetFormDialog } from "@/components/assets/AssetFormDialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

export default function AssetsPage() {
  const searchParams = useSearchParams();
  const siteIdParam = searchParams.get("siteId") as Id<"sites"> | null;

  const sites = useQuery(api.sites.list, {});
  const assets = useQuery(api.assets.listForGeneration, {});
  const deleteAsset = useMutation(api.assets.remove);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Doc<"assets"> | null>(null);
  const [deletingAssetId, setDeletingAssetId] = useState<Id<"assets"> | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [filterSiteId, setFilterSiteId] = useState<string>(siteIdParam || "all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const filteredAssets = assets?.filter((asset) => {
    if (filterSiteId !== "all" && asset.siteId !== filterSiteId) return false;
    if (filterStatus !== "all" && asset.status !== filterStatus) return false;
    return true;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "operational":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "warning":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "critical":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      case "offline":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  const getCriticalityColor = (tier: string) => {
    switch (tier) {
      case "critical":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-300";
      case "essential":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400 border-orange-300";
      case "standard":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  const handleEdit = (asset: Doc<"assets">) => {
    setEditingAsset(asset);
    setIsDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingAssetId) return;

    setIsDeleting(true);
    try {
      await deleteAsset({ id: deletingAssetId });
      toast.success("Asset deleted successfully");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete asset";
      toast.error(message);
    } finally {
      setIsDeleting(false);
      setDeletingAssetId(null);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingAsset(null);
  };

  const clearFilters = () => {
    setFilterSiteId("all");
    setFilterStatus("all");
  };

  const hasFilters = filterSiteId !== "all" || filterStatus !== "all";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Assets</h1>
          <p className="text-muted-foreground">
            Manage equipment and machinery across all sites
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Asset
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">Site</label>
              <Select value={filterSiteId} onValueChange={setFilterSiteId}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All sites" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All sites</SelectItem>
                  {sites?.map((site) => (
                    <SelectItem key={site._id} value={site._id}>
                      {site.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground">Status</label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="operational">Operational</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="mr-2 h-4 w-4" />
                Clear filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Summary */}
      {assets && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Boxes className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold">{filteredAssets?.length || 0}</p>
                  <p className="text-sm text-muted-foreground">Total Assets</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-2xl font-bold">
                    {filteredAssets?.filter((a) => a.status === "operational").length || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Operational</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-600" />
                <div>
                  <p className="text-2xl font-bold">
                    {filteredAssets?.filter((a) => a.status === "warning").length || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Warning</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <div>
                  <p className="text-2xl font-bold">
                    {filteredAssets?.filter((a) => a.status === "critical" || a.status === "offline").length || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Critical/Offline</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Assets Grid */}
      {filteredAssets === undefined ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80 w-full rounded-lg" />
          ))}
        </div>
      ) : filteredAssets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Boxes className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium text-lg mb-2">
              {hasFilters ? "No matching assets" : "No assets yet"}
            </h3>
            <p className="text-muted-foreground text-center mb-4">
              {hasFilters
                ? "Try adjusting your filters to see more results"
                : "Add your first asset to get started"}
            </p>
            {hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Asset
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAssets.map((asset) => {
            const hoursPercent = (asset.operatingHours / asset.maxOperatingHours) * 100;
            const cyclesPercent = (asset.cycles / asset.maxCycles) * 100;

            return (
              <Card key={asset._id} className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-lg truncate">{asset.name}</CardTitle>
                      <CardDescription className="font-mono">
                        {asset.assetTag}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col gap-1 items-end shrink-0">
                      <Badge className={getStatusColor(asset.status)}>
                        {asset.status}
                      </Badge>
                      <Badge variant="outline" className={getCriticalityColor(asset.criticalityTier)}>
                        {asset.criticalityTier}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 space-y-4">
                  {/* Site */}
                  <div className="flex items-center gap-2 text-sm">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {asset.siteName} ({asset.siteCode})
                    </span>
                  </div>

                  {/* Equipment Info */}
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-muted-foreground">Equipment Class</p>
                      <p className="font-medium capitalize">
                        {asset.equipmentClass.replace(/_/g, " ")}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Manufacturer</p>
                      <p className="font-medium truncate" title={asset.manufacturer}>
                        {asset.manufacturer}
                      </p>
                    </div>
                  </div>

                  {/* Usage Metrics */}
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          Operating Hours
                        </span>
                        <span className="font-medium">
                          {asset.operatingHours.toLocaleString()} / {asset.maxOperatingHours.toLocaleString()}
                        </span>
                      </div>
                      <Progress
                        value={hoursPercent}
                        className="h-1.5"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Gauge className="h-3 w-3" />
                          Cycles
                        </span>
                        <span className="font-medium">
                          {asset.cycles.toLocaleString()} / {asset.maxCycles.toLocaleString()}
                        </span>
                      </div>
                      <Progress
                        value={cyclesPercent}
                        className="h-1.5"
                      />
                    </div>
                  </div>

                  {/* Condition Indicators */}
                  {asset.conditionIndicators && (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {asset.conditionIndicators.temperatureCelsius !== undefined && (
                        <Badge variant="outline" className="gap-1">
                          <Thermometer className="h-3 w-3" />
                          {asset.conditionIndicators.temperatureCelsius}°C
                        </Badge>
                      )}
                      {asset.conditionIndicators.vibrationLevel !== undefined && (
                        <Badge variant="outline" className="gap-1">
                          <Activity className="h-3 w-3" />
                          {asset.conditionIndicators.vibrationLevel}%
                        </Badge>
                      )}
                      {asset.conditionIndicators.flowEfficiency !== undefined && (
                        <Badge variant="outline" className="gap-1">
                          <Gauge className="h-3 w-3" />
                          {asset.conditionIndicators.flowEfficiency}%
                        </Badge>
                      )}
                      {asset.conditionIndicators.leakDetected && (
                        <Badge variant="destructive" className="gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          Leak
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Hazard Classes */}
                  <div className="flex flex-wrap gap-1">
                    {asset.hazardClasses.map((hazard) => (
                      <Badge key={hazard} variant="secondary" className="text-xs">
                        {hazard.replace(/_/g, " ")}
                      </Badge>
                    ))}
                  </div>
                </CardContent>

                {/* Actions */}
                <div className="p-4 pt-0 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleEdit(asset)}
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeletingAssetId(asset._id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Form Dialog */}
      <AssetFormDialog
        open={isDialogOpen}
        onOpenChange={handleDialogClose}
        asset={editingAsset}
        defaultSiteId={filterSiteId !== "all" ? filterSiteId as Id<"sites"> : undefined}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingAssetId} onOpenChange={() => setDeletingAssetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Asset</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this asset? This action cannot be
              undone. Any associated SOPs must be removed first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
