"use client";

import { useQuery } from "convex/react";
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
import {
  ArrowLeft,
  Building2,
  MapPin,
  Boxes,
  Clock,
  Calendar,
  Thermometer,
  ArrowRight,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function SiteDetailPage() {
  const params = useParams();
  const router = useRouter();
  const siteId = params.id as Id<"sites">;

  const site = useQuery(api.sites.get, { id: siteId });
  const assets = useQuery(api.assets.list, { siteId });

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

  const getAssetStatusColor = (status: string) => {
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

  if (site === undefined) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (site === null) {
    return (
      <div className="space-y-8">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building2 className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium text-lg mb-2">Site Not Found</h3>
            <p className="text-muted-foreground text-center mb-4">
              The site you&apos;re looking for doesn&apos;t exist or has been removed.
            </p>
            <Button asChild>
              <Link href="/sites">View All Sites</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">{site.name}</h1>
              <Badge className={getStatusColor(site.status)}>{site.status}</Badge>
            </div>
            <p className="text-muted-foreground font-mono">{site.code}</p>
          </div>
        </div>
        <Button asChild>
          <Link href={`/assets?siteId=${site._id}`}>
            <Boxes className="mr-2 h-4 w-4" />
            View Assets
          </Link>
        </Button>
      </div>

      {/* Site Details */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Location Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Location
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Address</p>
              <p className="font-medium">{site.location.address}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">City</p>
                <p className="font-medium">{site.location.city}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">State</p>
                <p className="font-medium">{site.location.state || "N/A"}</p>
              </div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Country</p>
              <p className="font-medium">{site.location.country}</p>
            </div>
            {site.location.coordinates && (
              <div>
                <p className="text-sm text-muted-foreground">Coordinates</p>
                <p className="font-mono text-sm">
                  {site.location.coordinates.lat.toFixed(4)}, {site.location.coordinates.lng.toFixed(4)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Operations Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Operations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Operating Hours</p>
                <p className="font-medium">{site.operationalProfile.operatingHours}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Throughput Tier</p>
                <p className="font-medium capitalize">{site.operationalProfile.throughputTier}</p>
              </div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Peak Seasons</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {site.operationalProfile.peakSeasons.map((season) => (
                  <Badge key={season} variant="outline" className="capitalize">
                    {season}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Thermometer className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Climate Zone</p>
                <p className="font-medium capitalize">{site.climateZone.replace("_", " ")}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Jurisdictions Card */}
        <Card>
          <CardHeader>
            <CardTitle>Jurisdictions</CardTitle>
            <CardDescription>Regulatory authorities for this site</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {site.jurisdictions.map((jurisdiction) => (
                <Badge key={jurisdiction} variant="secondary">
                  {jurisdiction}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Timestamps Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Record Info
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Created</p>
              <p className="font-medium">
                {new Date(site.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Last Updated</p>
              <p className="font-medium">
                {new Date(site.updatedAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assets Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Boxes className="h-5 w-5" />
                Assets at this Site
              </CardTitle>
              <CardDescription>
                {assets ? `${assets.length} assets registered` : "Loading..."}
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/assets?siteId=${site._id}`}>View All</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {assets === undefined ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : assets.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Boxes className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No assets at this site</p>
            </div>
          ) : (
            <div className="space-y-2">
              {assets.slice(0, 5).map((asset) => (
                <div
                  key={asset._id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                      <Boxes className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium">{asset.name}</p>
                      <p className="text-sm text-muted-foreground font-mono">
                        {asset.assetTag}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={getAssetStatusColor(asset.status)}>
                      {asset.status}
                    </Badge>
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/assets?siteId=${site._id}&assetId=${asset._id}`}>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
              {assets.length > 5 && (
                <p className="text-sm text-muted-foreground text-center pt-2">
                  And {assets.length - 5} more assets...
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
