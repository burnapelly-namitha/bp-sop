"use client";

import { useState, useEffect } from "react";
import { useMutation } from "convex/react";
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
import { AddressAutocomplete, AddressResult } from "@/components/address";
import { Badge } from "@/components/ui/badge";
import { X, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";

interface SiteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  site?: Doc<"sites"> | null;
  onSuccess?: () => void;
}

const CLIMATE_ZONES = [
  { value: "humid_subtropical", label: "Humid Subtropical" },
  { value: "mediterranean", label: "Mediterranean" },
  { value: "arid", label: "Arid" },
  { value: "temperate", label: "Temperate" },
  { value: "tropical", label: "Tropical" },
  { value: "continental", label: "Continental" },
  { value: "polar", label: "Polar" },
];

const THROUGHPUT_TIERS = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const OPERATING_HOURS = [
  { value: "24/7", label: "24/7" },
  { value: "extended", label: "Extended (16-20 hrs)" },
  { value: "standard", label: "Standard (8-12 hrs)" },
  { value: "limited", label: "Limited (< 8 hrs)" },
];

const SEASONS = ["spring", "summer", "fall", "winter"];

interface FormData {
  name: string;
  code: string;
  location: {
    address: string;
    city: string;
    state: string;
    country: string;
    coordinates?: { lat: number; lng: number };
  };
  climateZone: string;
  operationalProfile: {
    throughputTier: string;
    operatingHours: string;
    peakSeasons: string[];
  };
  jurisdictions: string[];
}

const initialFormData: FormData = {
  name: "",
  code: "",
  location: {
    address: "",
    city: "",
    state: "",
    country: "",
  },
  climateZone: "temperate",
  operationalProfile: {
    throughputTier: "medium",
    operatingHours: "standard",
    peakSeasons: [],
  },
  jurisdictions: [],
};

export function SiteFormDialog({
  open,
  onOpenChange,
  site,
  onSuccess,
}: SiteFormDialogProps) {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [jurisdictionInput, setJurisdictionInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createSite = useMutation(api.sites.create);
  const updateSite = useMutation(api.sites.update);

  const isEditing = !!site;

  // Populate form when editing
  useEffect(() => {
    if (site) {
      setFormData({
        name: site.name,
        code: site.code,
        location: site.location,
        climateZone: site.climateZone,
        operationalProfile: site.operationalProfile,
        jurisdictions: site.jurisdictions,
      });
    } else {
      setFormData(initialFormData);
    }
  }, [site, open]);

  const handleAddressSelect = (result: AddressResult) => {
    setFormData((prev) => ({
      ...prev,
      location: {
        address: result.address,
        city: result.city,
        state: result.state,
        country: result.country,
        coordinates: result.coordinates,
      },
    }));

    // Auto-add state as jurisdiction if not already present
    if (result.state && !formData.jurisdictions.includes(result.state)) {
      setFormData((prev) => ({
        ...prev,
        jurisdictions: [...prev.jurisdictions, result.state],
      }));
    }
  };

  const handleAddJurisdiction = () => {
    const value = jurisdictionInput.trim().toUpperCase();
    if (value && !formData.jurisdictions.includes(value)) {
      setFormData((prev) => ({
        ...prev,
        jurisdictions: [...prev.jurisdictions, value],
      }));
      setJurisdictionInput("");
    }
  };

  const handleRemoveJurisdiction = (jurisdiction: string) => {
    setFormData((prev) => ({
      ...prev,
      jurisdictions: prev.jurisdictions.filter((j) => j !== jurisdiction),
    }));
  };

  const togglePeakSeason = (season: string) => {
    setFormData((prev) => ({
      ...prev,
      operationalProfile: {
        ...prev.operationalProfile,
        peakSeasons: prev.operationalProfile.peakSeasons.includes(season)
          ? prev.operationalProfile.peakSeasons.filter((s) => s !== season)
          : [...prev.operationalProfile.peakSeasons, season],
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (isEditing && site) {
        await updateSite({
          id: site._id,
          name: formData.name,
          location: formData.location,
          climateZone: formData.climateZone,
          operationalProfile: formData.operationalProfile,
          jurisdictions: formData.jurisdictions,
        });
        toast.success("Site updated successfully");
      } else {
        await createSite(formData);
        toast.success("Site created successfully");
      }
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to save site";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Site" : "Add New Site"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the site information below"
              : "Enter the details for the new operational site"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Site Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g., Atlanta Main Station"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="code">Site Code</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="e.g., ATL-001"
                required
                disabled={isEditing}
              />
            </div>
          </div>

          {/* Address Autocomplete */}
          <div className="space-y-2">
            <Label>Address</Label>
            <AddressAutocomplete
              onAddressSelect={handleAddressSelect}
              defaultValue={formData.location.address}
              placeholder="Start typing an address..."
            />
            {formData.location.coordinates && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
                <MapPin className="h-4 w-4" />
                <span>
                  {formData.location.city}, {formData.location.state},{" "}
                  {formData.location.country}
                </span>
                <span className="text-xs">
                  ({formData.location.coordinates.lat.toFixed(4)},{" "}
                  {formData.location.coordinates.lng.toFixed(4)})
                </span>
              </div>
            )}
          </div>

          {/* Climate Zone */}
          <div className="space-y-2">
            <Label>Climate Zone</Label>
            <Select
              value={formData.climateZone}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, climateZone: value }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select climate zone" />
              </SelectTrigger>
              <SelectContent>
                {CLIMATE_ZONES.map((zone) => (
                  <SelectItem key={zone.value} value={zone.value}>
                    {zone.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Operational Profile */}
          <div className="space-y-4">
            <h4 className="font-medium">Operational Profile</h4>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Throughput Tier</Label>
                <Select
                  value={formData.operationalProfile.throughputTier}
                  onValueChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      operationalProfile: {
                        ...prev.operationalProfile,
                        throughputTier: value,
                      },
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select tier" />
                  </SelectTrigger>
                  <SelectContent>
                    {THROUGHPUT_TIERS.map((tier) => (
                      <SelectItem key={tier.value} value={tier.value}>
                        {tier.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Operating Hours</Label>
                <Select
                  value={formData.operationalProfile.operatingHours}
                  onValueChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      operationalProfile: {
                        ...prev.operationalProfile,
                        operatingHours: value,
                      },
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select hours" />
                  </SelectTrigger>
                  <SelectContent>
                    {OPERATING_HOURS.map((hours) => (
                      <SelectItem key={hours.value} value={hours.value}>
                        {hours.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Peak Seasons</Label>
              <div className="flex flex-wrap gap-2">
                {SEASONS.map((season) => (
                  <Badge
                    key={season}
                    variant={
                      formData.operationalProfile.peakSeasons.includes(season)
                        ? "default"
                        : "outline"
                    }
                    className="cursor-pointer capitalize"
                    onClick={() => togglePeakSeason(season)}
                  >
                    {season}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Jurisdictions */}
          <div className="space-y-2">
            <Label>Jurisdictions</Label>
            <div className="flex gap-2">
              <Input
                value={jurisdictionInput}
                onChange={(e) => setJurisdictionInput(e.target.value)}
                placeholder="Add jurisdiction (e.g., TX, FEDERAL)"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddJurisdiction();
                  }
                }}
              />
              <Button type="button" variant="outline" onClick={handleAddJurisdiction}>
                Add
              </Button>
            </div>
            {formData.jurisdictions.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.jurisdictions.map((jurisdiction) => (
                  <Badge
                    key={jurisdiction}
                    variant="secondary"
                    className="gap-1"
                  >
                    {jurisdiction}
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={() => handleRemoveJurisdiction(jurisdiction)}
                    />
                  </Badge>
                ))}
              </div>
            )}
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
                "Update Site"
              ) : (
                "Create Site"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
