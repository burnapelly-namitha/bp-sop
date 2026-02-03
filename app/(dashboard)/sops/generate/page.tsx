"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id, Doc } from "@/convex/_generated/dataModel";
import { useChatContext } from "@/components/layout/chat-context";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Building2,
  Boxes,
  ClipboardList,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Check,
  Loader2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, name: "Select Site", icon: Building2 },
  { id: 2, name: "Select Equipment", icon: Boxes },
  { id: 3, name: "Select Task", icon: ClipboardList },
  { id: 4, name: "Review & Generate", icon: Sparkles },
];

export default function GenerateSOPPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read URL params for pre-filling
  const urlSiteId = searchParams.get("siteId") as Id<"sites"> | null;
  const urlAssetId = searchParams.get("assetId") as Id<"assets"> | null;

  const [currentStep, setCurrentStep] = useState(1);
  const [selectedSiteId, setSelectedSiteId] = useState<Id<"sites"> | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<Id<"assets"> | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<Id<"taskTemplates"> | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const { setContext, setSopContext } = useChatContext();

  // Set chat context for generation help
  useEffect(() => {
    setContext("generation");
    setSopContext(null);

    return () => {
      setContext("general");
    };
  }, [setContext, setSopContext]);

  // Initialize from URL params (only once)
  useEffect(() => {
    if (initialized) return;

    if (urlSiteId && urlAssetId) {
      setSelectedSiteId(urlSiteId);
      setSelectedAssetId(urlAssetId);
      setCurrentStep(3); // Jump to task selection
      setInitialized(true);
    } else if (urlSiteId) {
      setSelectedSiteId(urlSiteId);
      setCurrentStep(2); // Jump to asset selection
      setInitialized(true);
    } else {
      setInitialized(true);
    }
  }, [urlSiteId, urlAssetId, initialized]);

  // Queries
  const sites = useQuery(api.sites.list, {});
  const assets = useQuery(
    api.assets.list,
    selectedSiteId ? { siteId: selectedSiteId } : "skip"
  );
  const tasks = useQuery(
    api.taskTemplates.listForAsset,
    selectedAssetId ? { assetId: selectedAssetId } : "skip"
  );

  // Get selected items for display
  const selectedSite = sites?.find((s: Doc<"sites">) => s._id === selectedSiteId);
  const selectedAsset = assets?.find((a: Doc<"assets">) => a._id === selectedAssetId);
  const selectedTask = tasks?.find((t: Doc<"taskTemplates">) => t._id === selectedTaskId);

  // Generate action
  const generateSOP = useAction(api.generation.orchestrator.generateSOP);

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return !!selectedSiteId;
      case 2:
        return !!selectedAssetId;
      case 3:
        return !!selectedTaskId;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (currentStep < 4 && canProceed()) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleGenerate = async () => {
    if (!selectedSiteId || !selectedAssetId || !selectedTaskId) {
      toast.error("Please complete all selections");
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateSOP({
        siteId: selectedSiteId,
        assetId: selectedAssetId,
        taskTemplateId: selectedTaskId,
        requestedBy: "current-user", // TODO: Get from auth
      });

      toast.success("SOP generated successfully!");
      router.push(`/sops/${result.sopId}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to generate SOP"
      );
      setIsGenerating(false);
    }
  };

  // Calculate risk tier preview
  const getRiskTierPreview = () => {
    if (!selectedAsset || !selectedTask) return null;

    const highRiskHazards = ["flammable", "electrical", "high_voltage", "confined_space"];
    const highRiskTags = ["lockout_tagout", "confined_space", "hot_work", "arc_flash"];

    if (
      selectedAsset.hazardClasses.some((h: string) => highRiskHazards.includes(h)) ||
      selectedTask.safetyTags.some((t: string) => highRiskTags.includes(t)) ||
      selectedTask.isSafetyCritical
    ) {
      return "HIGH";
    }

    if (selectedAsset.criticalityTier === "critical") {
      return "MEDIUM";
    }

    return "LOW";
  };

  const riskTier = getRiskTierPreview();

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Generate SOP</h1>
        <p className="text-muted-foreground">
          Use the wizard to create a new standard operating procedure
        </p>
      </div>

      {/* Progress steps */}
      <nav aria-label="Progress">
        <ol className="flex items-center justify-between">
          {STEPS.map((step, index) => (
            <li key={step.id} className="flex items-center">
              <div
                className={cn(
                  "flex items-center gap-2",
                  step.id < currentStep && "text-primary",
                  step.id === currentStep && "text-primary font-medium",
                  step.id > currentStep && "text-muted-foreground"
                )}
              >
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full border-2",
                    step.id < currentStep &&
                      "border-primary bg-primary text-primary-foreground",
                    step.id === currentStep && "border-primary bg-primary/10",
                    step.id > currentStep && "border-muted"
                  )}
                >
                  {step.id < currentStep ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <step.icon className="h-5 w-5" />
                  )}
                </div>
                <span className="hidden sm:block text-sm">{step.name}</span>
              </div>
              {index < STEPS.length - 1 && (
                <div
                  className={cn(
                    "mx-4 h-0.5 w-12 sm:w-24",
                    step.id < currentStep ? "bg-primary" : "bg-muted"
                  )}
                />
              )}
            </li>
          ))}
        </ol>
      </nav>

      {/* Step content */}
      <Card>
        <CardHeader>
          <CardTitle>{STEPS[currentStep - 1].name}</CardTitle>
          <CardDescription>
            {currentStep === 1 && "Choose the site where this SOP will be used"}
            {currentStep === 2 && "Select the equipment this SOP applies to"}
            {currentStep === 3 && "Choose the maintenance task"}
            {currentStep === 4 && "Review your selections and generate the SOP"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Step 1: Site Selection */}
          {currentStep === 1 && (
            <div className="space-y-4">
              {sites === undefined ? (
                <Skeleton className="h-10 w-full" />
              ) : sites.length === 0 ? (
                <p className="text-muted-foreground">
                  No sites available. Please create a site first.
                </p>
              ) : (
                <Select
                  value={selectedSiteId || ""}
                  onValueChange={(value) => {
                    setSelectedSiteId(value as Id<"sites">);
                    setSelectedAssetId(null);
                    setSelectedTaskId(null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a site" />
                  </SelectTrigger>
                  <SelectContent>
                    {sites.map((site: Doc<"sites">) => (
                      <SelectItem key={site._id} value={site._id}>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{site.name}</span>
                          <span className="text-muted-foreground">
                            ({site.code})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {selectedSite && (
                <div className="rounded-lg border p-4 bg-muted/50">
                  <h4 className="font-medium mb-2">Site Details</h4>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Location</dt>
                      <dd>{selectedSite.location.city}, {selectedSite.location.state}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Climate Zone</dt>
                      <dd className="capitalize">{selectedSite.climateZone.replace("_", " ")}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Jurisdictions</dt>
                      <dd>{selectedSite.jurisdictions.join(", ")}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Operating Hours</dt>
                      <dd>{selectedSite.operationalProfile.operatingHours}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Asset Selection */}
          {currentStep === 2 && (
            <div className="space-y-4">
              {assets === undefined ? (
                <Skeleton className="h-10 w-full" />
              ) : assets.length === 0 ? (
                <p className="text-muted-foreground">
                  No assets at this site. Please add equipment first.
                </p>
              ) : (
                <Select
                  value={selectedAssetId || ""}
                  onValueChange={(value) => {
                    setSelectedAssetId(value as Id<"assets">);
                    setSelectedTaskId(null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select equipment" />
                  </SelectTrigger>
                  <SelectContent>
                    {assets.map((asset: Doc<"assets">) => (
                      <SelectItem key={asset._id} value={asset._id}>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{asset.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {asset.equipmentClass.replace("_", " ")}
                          </Badge>
                          {asset.hazardClasses.includes("flammable") && (
                            <AlertTriangle className="h-4 w-4 text-yellow-500" />
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {selectedAsset && (
                <div className="rounded-lg border p-4 bg-muted/50">
                  <h4 className="font-medium mb-2">Equipment Details</h4>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Manufacturer</dt>
                      <dd>{selectedAsset.manufacturer}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Model</dt>
                      <dd>{selectedAsset.model}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Criticality</dt>
                      <dd className="capitalize">{selectedAsset.criticalityTier}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Hazard Classes</dt>
                      <dd className="flex flex-wrap gap-1">
                        {selectedAsset.hazardClasses.map((h: string) => (
                          <Badge key={h} variant="secondary" className="text-xs">
                            {h}
                          </Badge>
                        ))}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Task Selection */}
          {currentStep === 3 && (
            <div className="space-y-4">
              {tasks === undefined ? (
                <Skeleton className="h-10 w-full" />
              ) : tasks.length === 0 ? (
                <p className="text-muted-foreground">
                  No tasks available for this equipment class.
                </p>
              ) : (
                <div className="space-y-2">
                  {tasks.map((task: Doc<"taskTemplates">) => (
                    <div
                      key={task._id}
                      onClick={() => setSelectedTaskId(task._id)}
                      className={cn(
                        "flex items-center justify-between p-4 rounded-lg border cursor-pointer transition-colors",
                        selectedTaskId === task._id
                          ? "border-primary bg-primary/5"
                          : "hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        {selectedTaskId === task._id ? (
                          <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                            <Check className="h-3 w-3 text-primary-foreground" />
                          </div>
                        ) : (
                          <div className="h-5 w-5 rounded-full border-2" />
                        )}
                        <div>
                          <p className="font-medium">{task.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {task.description}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {task.isSafetyCritical && (
                          <Badge variant="destructive">Safety Critical</Badge>
                        )}
                        <Badge variant="outline">{task.category}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 4: Review */}
          {currentStep === 4 && (
            <div className="space-y-6">
              {/* Summary */}
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-lg border p-4">
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">
                    Site
                  </h4>
                  <p className="font-medium">{selectedSite?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedSite?.code}
                  </p>
                </div>
                <div className="rounded-lg border p-4">
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">
                    Equipment
                  </h4>
                  <p className="font-medium">{selectedAsset?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedAsset?.manufacturer} {selectedAsset?.model}
                  </p>
                </div>
                <div className="rounded-lg border p-4">
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">
                    Task
                  </h4>
                  <p className="font-medium">{selectedTask?.name}</p>
                  <p className="text-sm text-muted-foreground capitalize">
                    {selectedTask?.category}
                  </p>
                </div>
              </div>

              {/* Risk Classification Preview */}
              {riskTier && (
                <div
                  className={cn(
                    "rounded-lg border p-4",
                    riskTier === "HIGH" &&
                      "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-900/20",
                    riskTier === "MEDIUM" &&
                      "border-yellow-200 bg-yellow-50 dark:border-yellow-900 dark:bg-yellow-900/20",
                    riskTier === "LOW" &&
                      "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-900/20"
                  )}
                >
                  <div className="flex items-center gap-3">
                    {riskTier === "HIGH" && (
                      <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                    )}
                    <div>
                      <h4 className="font-medium">
                        Estimated Risk Tier:{" "}
                        <span
                          className={cn(
                            riskTier === "HIGH" && "text-red-600 dark:text-red-400",
                            riskTier === "MEDIUM" && "text-yellow-600 dark:text-yellow-400",
                            riskTier === "LOW" && "text-green-600 dark:text-green-400"
                          )}
                        >
                          {riskTier}
                        </span>
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {riskTier === "HIGH" &&
                          "Requires Safety Specialist → SME → EHS Manager approval"}
                        {riskTier === "MEDIUM" && "Requires SME approval"}
                        {riskTier === "LOW" && "Can be expedited with minimal review"}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* What will be generated */}
              <div className="rounded-lg border p-4 bg-muted/50">
                <h4 className="font-medium mb-2">What will be generated:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    Complete SOP with all sections (prerequisites, PPE, steps, etc.)
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    Safety classifications and warnings
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    OEM and regulatory citations
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    Emergency procedures
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    AI decision log for transparency
                  </li>
                </ul>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation buttons */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={handleBack}
          disabled={currentStep === 1 || isGenerating}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        {currentStep < 4 ? (
          <Button onClick={handleNext} disabled={!canProceed()}>
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button
            onClick={handleGenerate}
            disabled={isGenerating || !canProceed()}
            className="min-w-[140px]"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate SOP
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
