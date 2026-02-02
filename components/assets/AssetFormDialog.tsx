"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id, Doc } from "@/convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface AssetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset?: Doc<"assets"> | null;
  defaultSiteId?: Id<"sites">;
  onSuccess?: () => void;
}

const EQUIPMENT_CLASSES = [
  { value: "fuel_dispenser", label: "Fuel Dispenser" },
  { value: "electrical_panel", label: "Electrical Panel" },
  { value: "hvac", label: "HVAC" },
  { value: "pump", label: "Pump" },
  { value: "compressor", label: "Compressor" },
  { value: "generator", label: "Generator" },
  { value: "tank", label: "Storage Tank" },
  { value: "valve", label: "Valve" },
  { value: "meter", label: "Meter" },
  { value: "sensor", label: "Sensor" },
  { value: "motor", label: "Motor" },
  { value: "transformer", label: "Transformer" },
  { value: "other", label: "Other" },
];

const CRITICALITY_TIERS = [
  { value: "critical", label: "Critical - Essential for operations" },
  { value: "essential", label: "Essential - Important but has backup" },
  { value: "standard", label: "Standard - Normal priority" },
];

const HAZARD_CLASSES = [
  { value: "flammable", label: "Flammable" },
  { value: "electrical", label: "Electrical" },
  { value: "confined_space", label: "Confined Space" },
  { value: "pressurized", label: "Pressurized" },
  { value: "chemical", label: "Chemical" },
  { value: "thermal", label: "Thermal" },
  { value: "rotating_equipment", label: "Rotating Equipment" },
  { value: "noise", label: "High Noise" },
];

interface FormData {
  siteId: Id<"sites"> | "";
  name: string;
  assetTag: string;
  equipmentClass: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  installDate: string;
  warrantyExpiry: string;
  hazardClasses: string[];
  criticalityTier: string;
  operatingHours: number;
  maxOperatingHours: number;
  cycles: number;
  maxCycles: number;
}

const initialFormData: FormData = {
  siteId: "",
  name: "",
  assetTag: "",
  equipmentClass: "pump",
  manufacturer: "",
  model: "",
  serialNumber: "",
  installDate: "",
  warrantyExpiry: "",
  hazardClasses: [],
  criticalityTier: "standard",
  operatingHours: 0,
  maxOperatingHours: 20000,
  cycles: 0,
  maxCycles: 50000,
};

export function AssetFormDialog({
  open,
  onOpenChange,
  asset,
  defaultSiteId,
  onSuccess,
}: AssetFormDialogProps) {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sites = useQuery(api.sites.list, {});
  const createAsset = useMutation(api.assets.create);
  const updateAsset = useMutation(api.assets.update);

  const isEditing = !!asset;

  // Populate form when editing or when defaultSiteId changes
  useEffect(() => {
    if (asset) {
      setFormData({
        siteId: asset.siteId,
        name: asset.name,
        assetTag: asset.assetTag,
        equipmentClass: asset.equipmentClass,
        manufacturer: asset.manufacturer,
        model: asset.model,
        serialNumber: asset.serialNumber,
        installDate: asset.installDate,
        warrantyExpiry: asset.warrantyExpiry || "",
        hazardClasses: asset.hazardClasses,
        criticalityTier: asset.criticalityTier,
        operatingHours: asset.operatingHours,
        maxOperatingHours: asset.maxOperatingHours,
        cycles: asset.cycles,
        maxCycles: asset.maxCycles,
      });
    } else {
      setFormData({
        ...initialFormData,
        siteId: defaultSiteId || "",
      });
    }
  }, [asset, defaultSiteId, open]);

  const toggleHazardClass = (hazard: string) => {
    setFormData((prev) => ({
      ...prev,
      hazardClasses: prev.hazardClasses.includes(hazard)
        ? prev.hazardClasses.filter((h) => h !== hazard)
        : [...prev.hazardClasses, hazard],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.siteId) {
      toast.error("Please select a site");
      return;
    }

    setIsSubmitting(true);

    try {
      if (isEditing && asset) {
        await updateAsset({
          id: asset._id,
          name: formData.name,
          equipmentClass: formData.equipmentClass,
          manufacturer: formData.manufacturer,
          hazardClasses: formData.hazardClasses,
          criticalityTier: formData.criticalityTier,
          operatingHours: formData.operatingHours,
          cycles: formData.cycles,
        });
        toast.success("Asset updated successfully");
      } else {
        await createAsset({
          siteId: formData.siteId as Id<"sites">,
          name: formData.name,
          assetTag: formData.assetTag,
          equipmentClass: formData.equipmentClass,
          manufacturer: formData.manufacturer,
          model: formData.model,
          serialNumber: formData.serialNumber,
          installDate: formData.installDate,
          warrantyExpiry: formData.warrantyExpiry || undefined,
          hazardClasses: formData.hazardClasses,
          criticalityTier: formData.criticalityTier,
          operatingHours: formData.operatingHours || undefined,
          maxOperatingHours: formData.maxOperatingHours || undefined,
          cycles: formData.cycles || undefined,
          maxCycles: formData.maxCycles || undefined,
        });
        toast.success("Asset created successfully");
      }
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to save asset";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Asset" : "Add New Asset"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the asset information below"
              : "Enter the details for the new asset"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Site Selection */}
          <div className="space-y-2">
            <Label>Site</Label>
            <Select
              value={formData.siteId}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, siteId: value as Id<"sites"> }))
              }
              disabled={isEditing}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a site" />
              </SelectTrigger>
              <SelectContent>
                {sites?.map((site) => (
                  <SelectItem key={site._id} value={site._id}>
                    {site.name} ({site.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Asset Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g., Main Fuel Pump #1"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="assetTag">Asset Tag</Label>
              <Input
                id="assetTag"
                value={formData.assetTag}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    assetTag: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="e.g., FP-ATL-001"
                required
                disabled={isEditing}
              />
            </div>
          </div>

          {/* Equipment Class & Criticality */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Equipment Class</Label>
              <Select
                value={formData.equipmentClass}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, equipmentClass: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select equipment class" />
                </SelectTrigger>
                <SelectContent>
                  {EQUIPMENT_CLASSES.map((eq) => (
                    <SelectItem key={eq.value} value={eq.value}>
                      {eq.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Criticality Tier</Label>
              <Select
                value={formData.criticalityTier}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, criticalityTier: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select criticality" />
                </SelectTrigger>
                <SelectContent>
                  {CRITICALITY_TIERS.map((tier) => (
                    <SelectItem key={tier.value} value={tier.value}>
                      {tier.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Manufacturer Info */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="manufacturer">Manufacturer</Label>
              <Input
                id="manufacturer"
                value={formData.manufacturer}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, manufacturer: e.target.value }))
                }
                placeholder="e.g., Gilbarco"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Input
                id="model"
                value={formData.model}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, model: e.target.value }))
                }
                placeholder="e.g., Encore 700"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="serialNumber">Serial Number</Label>
              <Input
                id="serialNumber"
                value={formData.serialNumber}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, serialNumber: e.target.value }))
                }
                placeholder="e.g., SN123456"
                required
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="installDate">Install Date</Label>
              <Input
                id="installDate"
                type="date"
                value={formData.installDate}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, installDate: e.target.value }))
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="warrantyExpiry">Warranty Expiry (Optional)</Label>
              <Input
                id="warrantyExpiry"
                type="date"
                value={formData.warrantyExpiry}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, warrantyExpiry: e.target.value }))
                }
              />
            </div>
          </div>

          {/* Usage Limits */}
          <div className="space-y-4">
            <h4 className="font-medium">Usage Limits</h4>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="operatingHours">Current Operating Hours</Label>
                <Input
                  id="operatingHours"
                  type="number"
                  min="0"
                  value={formData.operatingHours}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      operatingHours: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxOperatingHours">Max Operating Hours</Label>
                <Input
                  id="maxOperatingHours"
                  type="number"
                  min="0"
                  value={formData.maxOperatingHours}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      maxOperatingHours: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="cycles">Current Cycles</Label>
                <Input
                  id="cycles"
                  type="number"
                  min="0"
                  value={formData.cycles}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      cycles: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxCycles">Max Cycles</Label>
                <Input
                  id="maxCycles"
                  type="number"
                  min="0"
                  value={formData.maxCycles}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      maxCycles: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Hazard Classes */}
          <div className="space-y-2">
            <Label>Hazard Classes</Label>
            <div className="flex flex-wrap gap-2">
              {HAZARD_CLASSES.map((hazard) => (
                <Badge
                  key={hazard.value}
                  variant={
                    formData.hazardClasses.includes(hazard.value)
                      ? "default"
                      : "outline"
                  }
                  className="cursor-pointer"
                  onClick={() => toggleHazardClass(hazard.value)}
                >
                  {formData.hazardClasses.includes(hazard.value) && (
                    <X className="h-3 w-3 mr-1" />
                  )}
                  {hazard.label}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Select all hazard classes that apply to this asset
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isEditing ? "Updating..." : "Creating..."}
                </>
              ) : isEditing ? (
                "Update Asset"
              ) : (
                "Create Asset"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
