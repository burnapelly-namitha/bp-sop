"use client";

import { useState } from "react";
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
  Layers,
  Play,
  Pause,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Building2,
  FileText,
  Loader2,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

export default function BatchOperationsPage() {
  const sites = useQuery(api.sites.list, {});
  const assets = useQuery(api.assets.list, {});

  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  const [selectedEquipmentClasses, setSelectedEquipmentClasses] = useState<string[]>([]);

  // Get unique equipment classes from assets
  const equipmentClasses = [...new Set(assets?.map((a) => a.equipmentClass) || [])];

  const toggleSite = (siteId: string) => {
    setSelectedSites((prev) =>
      prev.includes(siteId)
        ? prev.filter((id) => id !== siteId)
        : [...prev, siteId]
    );
  };

  const toggleEquipmentClass = (ec: string) => {
    setSelectedEquipmentClasses((prev) =>
      prev.includes(ec) ? prev.filter((c) => c !== ec) : [...prev, ec]
    );
  };

  // Calculate how many SOPs would be generated
  const eligibleAssets = assets?.filter((asset) => {
    if (selectedSites.length > 0 && !selectedSites.includes(asset.siteId)) {
      return false;
    }
    if (
      selectedEquipmentClasses.length > 0 &&
      !selectedEquipmentClasses.includes(asset.equipmentClass)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Batch Operations</h1>
          <p className="text-muted-foreground">
            Generate SOPs in bulk for multiple assets and sites
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Configuration Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* Site Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Select Sites
              </CardTitle>
              <CardDescription>
                Choose which sites to include in the batch generation
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sites === undefined ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading sites...
                </div>
              ) : sites.length === 0 ? (
                <p className="text-muted-foreground">No sites available</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {sites.map((site) => (
                    <div
                      key={site._id}
                      className="flex items-center space-x-3 rounded-lg border p-3"
                    >
                      <Checkbox
                        id={`site-${site._id}`}
                        checked={selectedSites.includes(site._id)}
                        onCheckedChange={() => toggleSite(site._id)}
                      />
                      <Label
                        htmlFor={`site-${site._id}`}
                        className="flex-1 cursor-pointer"
                      >
                        <span className="font-medium">{site.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {site.code} · {assets?.filter((a) => a.siteId === site._id).length || 0} assets
                        </span>
                      </Label>
                    </div>
                  ))}
                </div>
              )}
              {sites && sites.length > 0 && (
                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedSites(sites.map((s) => s._id))}
                  >
                    Select All
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedSites([])}
                  >
                    Clear All
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Equipment Class Filter */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Layers className="h-5 w-5" />
                Equipment Classes
              </CardTitle>
              <CardDescription>
                Optionally filter by equipment class (leave empty for all)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {equipmentClasses.length === 0 ? (
                <p className="text-muted-foreground">No equipment classes found</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {equipmentClasses.map((ec) => (
                    <Badge
                      key={ec}
                      variant={
                        selectedEquipmentClasses.includes(ec) ? "default" : "outline"
                      }
                      className="cursor-pointer capitalize"
                      onClick={() => toggleEquipmentClass(ec)}
                    >
                      {ec.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Task Templates */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Task Categories
              </CardTitle>
              <CardDescription>
                Select which types of SOPs to generate
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {["Inspection", "Maintenance", "Repair", "Emergency"].map((category) => (
                  <div
                    key={category}
                    className="flex items-center space-x-3 rounded-lg border p-3"
                  >
                    <Checkbox id={`cat-${category}`} defaultChecked />
                    <Label htmlFor={`cat-${category}`} className="cursor-pointer">
                      {category}
                    </Label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Summary Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Generation Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Selected Sites</span>
                  <span className="font-medium">
                    {selectedSites.length || "All"} of {sites?.length || 0}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Equipment Classes</span>
                  <span className="font-medium">
                    {selectedEquipmentClasses.length || "All"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Eligible Assets</span>
                  <span className="font-medium">{eligibleAssets?.length || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Est. SOPs to Generate</span>
                  <span className="font-medium text-primary">
                    {(eligibleAssets?.length || 0) * 4}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t">
                <Button className="w-full" size="lg" disabled={!eligibleAssets?.length}>
                  <Play className="mr-2 h-4 w-4" />
                  Start Batch Generation
                </Button>
                <p className="text-xs text-muted-foreground text-center mt-2">
                  This feature requires AI integration (Phase 4)
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Recent Jobs - Placeholder */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Jobs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No batch jobs yet</p>
                <p className="text-xs mt-1">
                  Jobs will appear here once you start a batch generation
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
