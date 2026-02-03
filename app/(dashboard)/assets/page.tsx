"use client";

import { useState, useEffect } from "react";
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
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Search,
  MapPin,
} from "lucide-react";
import { Input } from "@/components/ui/input";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type StatusFilter = "operational" | "warning" | "critical" | "offline" | undefined;

const EQUIPMENT_CLASSES = [
  { value: "fuel_dispenser", label: "Fuel Dispenser" },
  { value: "atg_system", label: "ATG System" },
  { value: "electrical_panel", label: "Electrical Panel" },
  { value: "tank", label: "Tank" },
  { value: "pump", label: "Pump" },
  { value: "generator", label: "Generator" },
  { value: "vapor_recovery", label: "Vapor Recovery" },
  { value: "pos_system", label: "POS System" },
  { value: "tank_monitor", label: "Tank Monitor" },
  { value: "lighting", label: "Lighting" },
  { value: "hvac", label: "HVAC" },
  { value: "fire_suppression", label: "Fire Suppression" },
];

export default function AssetsPage() {
  const searchParams = useSearchParams();
  const siteIdParam = searchParams.get("siteId") as Id<"sites"> | null;

  const [filterSiteId, setFilterSiteId] = useState<string>(siteIdParam || "all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterEquipmentClass, setFilterEquipmentClass] = useState<string>("all");
  const [filterLocation, setFilterLocation] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [cursorHistory, setCursorHistory] = useState<(string | undefined)[]>([]);

  // Convert filter values to query args
  const siteIdArg = filterSiteId !== "all" ? (filterSiteId as Id<"sites">) : undefined;
  const statusArg: StatusFilter = filterStatus !== "all"
    ? (filterStatus as StatusFilter)
    : undefined;

  const sites = useQuery(api.sites.list, {});
  const assetsResult = useQuery(api.assets.listPaginated, {
    siteId: siteIdArg,
    status: statusArg,
    limit: 30,
    cursor,
  });
  const statusCounts = useQuery(api.assets.getStatusCounts, {
    siteId: siteIdArg,
  });
  const deleteAsset = useMutation(api.assets.remove);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Doc<"assets"> | null>(null);
  const [deletingAssetId, setDeletingAssetId] = useState<Id<"assets"> | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Reset pagination when filters change
  useEffect(() => {
    setCursor(undefined);
    setCursorHistory([]);
  }, [filterSiteId, filterStatus]);

  // Get unique locations from sites for the location filter
  const uniqueLocations = sites
    ? [...new Set(sites.map((site) => `${site.location.city}, ${site.location.state}`))]
        .sort()
    : [];

  // Apply client-side filters for equipment class, location, and search
  const filteredAssets = assetsResult?.assets.filter((asset) => {
    // Equipment class filter
    if (filterEquipmentClass !== "all" && asset.equipmentClass !== filterEquipmentClass) {
      return false;
    }

    // Location filter (based on site's city, state)
    if (filterLocation !== "all") {
      const site = sites?.find((s) => s._id === asset.siteId);
      if (site) {
        const assetLocation = `${site.location.city}, ${site.location.state}`;
        if (assetLocation !== filterLocation) {
          return false;
        }
      }
    }

    // Search filter (search in name, asset tag, manufacturer, model)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        asset.name.toLowerCase().includes(query) ||
        asset.assetTag.toLowerCase().includes(query) ||
        asset.manufacturer.toLowerCase().includes(query) ||
        asset.model.toLowerCase().includes(query) ||
        asset.equipmentClass.replace(/_/g, " ").toLowerCase().includes(query);
      if (!matchesSearch) {
        return false;
      }
    }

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
    setFilterEquipmentClass("all");
    setFilterLocation("all");
    setSearchQuery("");
  };

  const hasFilters =
    filterSiteId !== "all" ||
    filterStatus !== "all" ||
    filterEquipmentClass !== "all" ||
    filterLocation !== "all" ||
    searchQuery.trim() !== "";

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
          {/* All filters in one row, wrapping on smaller screens */}
          <div className="flex flex-wrap gap-4 items-end">
            {/* Search bar */}
            <div className="space-y-1.5 flex-1 min-w-[200px]">
              <label className="text-sm text-muted-foreground">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Name, tag, manufacturer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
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
              <label className="text-sm text-muted-foreground">Equipment Type</label>
              <Select value={filterEquipmentClass} onValueChange={setFilterEquipmentClass}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  {EQUIPMENT_CLASSES.map((ec) => (
                    <SelectItem key={ec.value} value={ec.value}>
                      {ec.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Location
              </label>
              <Select value={filterLocation} onValueChange={setFilterLocation}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All locations</SelectItem>
                  {uniqueLocations.map((location) => (
                    <SelectItem key={location} value={location}>
                      {location}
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
      {statusCounts && (
        <div className="grid gap-4 md:grid-cols-5">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Boxes className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold">{statusCounts.total}</p>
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
                  <p className="text-2xl font-bold">{statusCounts.operational}</p>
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
                  <p className="text-2xl font-bold">{statusCounts.warning}</p>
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
                  <p className="text-2xl font-bold">{statusCounts.critical}</p>
                  <p className="text-sm text-muted-foreground">Critical</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Boxes className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-2xl font-bold">{statusCounts.offline}</p>
                  <p className="text-sm text-muted-foreground">Offline</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Assets Grid */}
      {assetsResult === undefined ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80 w-full rounded-lg" />
          ))}
        </div>
      ) : filteredAssets?.length === 0 ? (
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
          {filteredAssets?.map((asset) => {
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
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Badge className={getStatusColor(asset.status)}>
                              {asset.status}
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="font-medium">Operational Status</p>
                            <p className="text-xs text-muted-foreground">Current health state of the asset</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Badge variant="outline" className={getCriticalityColor(asset.criticalityTier)}>
                              {asset.criticalityTier} priority
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="font-medium">Criticality Tier</p>
                            <p className="text-xs text-muted-foreground">
                              {asset.criticalityTier === "critical" && "Essential to operations - requires immediate attention if issues arise"}
                              {asset.criticalityTier === "essential" && "Important asset - should be addressed promptly"}
                              {asset.criticalityTier === "standard" && "Standard asset - can be scheduled for routine maintenance"}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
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
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge variant="outline" className="gap-1 cursor-help">
                                <Thermometer className="h-3 w-3" />
                                {asset.conditionIndicators.temperatureCelsius}°C
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="font-medium">Operating Temperature</p>
                              <p className="text-xs text-muted-foreground">
                                {asset.conditionIndicators.temperatureCelsius < 45 && "Normal operating range"}
                                {asset.conditionIndicators.temperatureCelsius >= 45 && asset.conditionIndicators.temperatureCelsius < 60 && "Elevated - monitor closely"}
                                {asset.conditionIndicators.temperatureCelsius >= 60 && "High temperature - potential overheating risk"}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {asset.conditionIndicators.vibrationLevel !== undefined && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge variant="outline" className="gap-1 cursor-help">
                                <Activity className="h-3 w-3" />
                                {asset.conditionIndicators.vibrationLevel}%
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="font-medium">Vibration Level</p>
                              <p className="text-xs text-muted-foreground">
                                {asset.conditionIndicators.vibrationLevel < 50 && "Low vibration - normal operation"}
                                {asset.conditionIndicators.vibrationLevel >= 50 && asset.conditionIndicators.vibrationLevel < 75 && "Moderate vibration - within acceptable limits"}
                                {asset.conditionIndicators.vibrationLevel >= 75 && "High vibration - may indicate bearing wear or misalignment"}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {asset.conditionIndicators.flowEfficiency !== undefined && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge variant="outline" className="gap-1 cursor-help">
                                <Gauge className="h-3 w-3" />
                                {asset.conditionIndicators.flowEfficiency}%
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="font-medium">Flow Efficiency</p>
                              <p className="text-xs text-muted-foreground">
                                {asset.conditionIndicators.flowEfficiency >= 95 && "Excellent - optimal flow rate"}
                                {asset.conditionIndicators.flowEfficiency >= 85 && asset.conditionIndicators.flowEfficiency < 95 && "Good - acceptable efficiency"}
                                {asset.conditionIndicators.flowEfficiency < 85 && "Below target - may indicate blockage or pump wear"}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {asset.conditionIndicators.leakDetected && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge variant="destructive" className="gap-1 cursor-help">
                                <AlertTriangle className="h-3 w-3" />
                                Leak
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="font-medium">Leak Detected</p>
                              <p className="text-xs text-muted-foreground">
                                Active leak detected - requires immediate inspection and repair
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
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
                    variant="default"
                    size="sm"
                    className="flex-1"
                    asChild
                  >
                    <Link href={`/sops/generate?siteId=${asset.siteId}&assetId=${asset._id}`}>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate SOP
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(asset)}
                  >
                    <Settings className="h-4 w-4" />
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

      {/* Pagination Controls */}
      {assetsResult && (filteredAssets?.length ?? 0) > 0 && (
        <div className="flex items-center justify-between border-t pt-4">
          <p className="text-sm text-muted-foreground">
            Showing {filteredAssets?.length ?? 0} assets
            {!assetsResult.isDone && " (more available)"}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (cursorHistory.length > 0) {
                  const newHistory = [...cursorHistory];
                  const prevCursor = newHistory.pop();
                  setCursorHistory(newHistory);
                  setCursor(prevCursor);
                }
              }}
              disabled={cursorHistory.length === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (assetsResult.nextCursor) {
                  setCursorHistory([...cursorHistory, cursor]);
                  setCursor(assetsResult.nextCursor);
                }
              }}
              disabled={assetsResult.isDone}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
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
