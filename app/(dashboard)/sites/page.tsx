"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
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
  Building2,
  MapPin,
  Plus,
  Settings,
  Trash2,
  Boxes,
  ArrowRight,
  Loader2,
  Globe,
  Search,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteFormDialog } from "@/components/sites/SiteFormDialog";
import { GlobeContainer } from "@/components/globe";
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
import { toast } from "sonner";

export default function SitesPage() {
  const sites = useQuery(api.sites.list, {});
  const assets = useQuery(api.assets.list, {});
  const deleteSite = useMutation(api.sites.remove);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<Doc<"sites"> | null>(null);
  const [deletingSiteId, setDeletingSiteId] = useState<Id<"sites"> | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showGlobe, setShowGlobe] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Filter sites based on search query
  const filteredSites = sites?.filter((site) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      site.name.toLowerCase().includes(query) ||
      site.code.toLowerCase().includes(query) ||
      site.location.city.toLowerCase().includes(query) ||
      site.location.state.toLowerCase().includes(query) ||
      site.location.country.toLowerCase().includes(query)
    );
  });

  const getAssetCount = (siteId: Id<"sites">) => {
    return assets?.filter((a) => a.siteId === siteId).length || 0;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "maintenance":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "inactive":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  const handleEdit = (site: Doc<"sites">) => {
    setEditingSite(site);
    setIsDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingSiteId) return;

    setIsDeleting(true);
    try {
      await deleteSite({ id: deletingSiteId });
      toast.success("Site deleted successfully");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete site";
      toast.error(message);
    } finally {
      setIsDeleting(false);
      setDeletingSiteId(null);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingSite(null);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sites</h1>
          <p className="text-muted-foreground">
            Manage operational sites and their locations
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowGlobe(!showGlobe)}
          >
            <Globe className="mr-2 h-4 w-4" />
            {showGlobe ? "Hide Globe" : "Show Globe"}
          </Button>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Site
          </Button>
        </div>
      </div>

      {/* Globe Visualization */}
      {showGlobe && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Site Locations
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 pb-4 px-4">
            <GlobeContainer height={350} />
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search sites by name, code, city, state..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-9"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {sites && (
          <p className="text-sm text-muted-foreground whitespace-nowrap">
            {searchQuery
              ? `${filteredSites?.length} of ${sites.length}`
              : `${sites.length} sites`}
          </p>
        )}
      </div>

      {/* Sites Grid */}
      {sites === undefined ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 w-full rounded-lg" />
          ))}
        </div>
      ) : filteredSites?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building2 className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium text-lg mb-2">
              {searchQuery ? "No matching sites" : "No sites yet"}
            </h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchQuery
                ? "Try adjusting your search"
                : "Add your first operational site to get started"}
            </p>
            {!searchQuery && (
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Site
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSites?.map((site) => {
            const assetCount = getAssetCount(site._id);
            return (
              <Card key={site._id} className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{site.name}</CardTitle>
                      <CardDescription className="font-mono">
                        {site.code}
                      </CardDescription>
                    </div>
                    <Badge className={getStatusColor(site.status)}>
                      {site.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 space-y-4">
                  {/* Location */}
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <p>{site.location.address}</p>
                      <p className="text-muted-foreground">
                        {site.location.city}, {site.location.state},{" "}
                        {site.location.country}
                      </p>
                      {site.location.coordinates && (
                        <p className="text-xs text-muted-foreground">
                          {site.location.coordinates.lat.toFixed(4)},{" "}
                          {site.location.coordinates.lng.toFixed(4)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-muted-foreground">Climate Zone</p>
                      <p className="capitalize font-medium">
                        {site.climateZone.replace("_", " ")}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Operating Hours</p>
                      <p className="font-medium">
                        {site.operationalProfile.operatingHours}
                      </p>
                    </div>
                  </div>

                  {/* Jurisdictions */}
                  <div className="flex flex-wrap gap-1">
                    {site.jurisdictions.map((j) => (
                      <Badge key={j} variant="outline" className="text-xs">
                        {j}
                      </Badge>
                    ))}
                  </div>

                  {/* Asset Count */}
                  <div className="flex items-center gap-2 text-sm">
                    <Boxes className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {assetCount} asset{assetCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                </CardContent>

                {/* Actions */}
                <div className="p-4 pt-0 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleEdit(site)}
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeletingSiteId(site._id)}
                    disabled={assetCount > 0}
                    title={
                      assetCount > 0
                        ? "Remove assets first"
                        : "Delete site"
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Button variant="default" size="sm" asChild>
                    <Link href={`/assets?siteId=${site._id}`}>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Form Dialog */}
      <SiteFormDialog
        open={isDialogOpen}
        onOpenChange={handleDialogClose}
        site={editingSite}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingSiteId} onOpenChange={() => setDeletingSiteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Site</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this site? This action cannot be
              undone.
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
