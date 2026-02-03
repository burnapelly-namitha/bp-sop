"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Upload,
  Building2,
  Boxes,
  Sparkles,
  Check,
  ArrowLeft,
  ArrowRight,
  FileInput,
  Loader2,
  AlertCircle,
  MapPin,
  Plus,
  Edit2,
  X,
} from "lucide-react";

// Wizard steps configuration
const STEPS = [
  { id: 1, name: "Upload Report", icon: Upload },
  { id: 2, name: "Verify Site", icon: Building2 },
  { id: 3, name: "Review Assets", icon: Boxes },
  { id: 4, name: "Generate SOPs", icon: Sparkles },
];

// Equipment classes
const EQUIPMENT_CLASSES = [
  { value: "fuel_dispenser", label: "Fuel Dispenser" },
  { value: "electrical_panel", label: "Electrical Panel" },
  { value: "hvac", label: "HVAC" },
  { value: "pump", label: "Pump" },
  { value: "compressor", label: "Compressor" },
  { value: "generator", label: "Generator" },
  { value: "tank", label: "Tank" },
  { value: "underground_storage_tank", label: "Underground Storage Tank" },
  { value: "valve", label: "Valve" },
  { value: "meter", label: "Meter" },
  { value: "sensor", label: "Sensor" },
  { value: "motor", label: "Motor" },
  { value: "transformer", label: "Transformer" },
  { value: "other", label: "Other" },
];

export default function IngestWizardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL parameters
  const urlReportId = searchParams.get("reportId");
  const urlStep = searchParams.get("step");

  // State
  const [currentStep, setCurrentStep] = useState(1);
  const [reportId, setReportId] = useState<Id<"ingestReports"> | null>(
    urlReportId as Id<"ingestReports"> | null
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [reportName, setReportName] = useState("");

  // Site verification state
  const [selectedSiteId, setSelectedSiteId] = useState<Id<"sites"> | null>(null);
  const [isCreatingNewSite, setIsCreatingNewSite] = useState(false);
  const [newSiteName, setNewSiteName] = useState("");
  const [newSiteCode, setNewSiteCode] = useState("");

  // Asset editing state
  const [editingAssetId, setEditingAssetId] = useState<Id<"ingestReportAssets"> | null>(null);

  // Completion state - tracks created assets after SOP generation
  const [createdAssetIds, setCreatedAssetIds] = useState<Id<"assets">[]>([]);
  const [isComplete, setIsComplete] = useState(false);

  // Convex queries
  const report = useQuery(
    api.ingestReports.getWithAssets,
    reportId ? { id: reportId } : "skip"
  );
  const sites = useQuery(api.sites.list, {});
  const assets = useQuery(
    api.ingestReportAssets.listByReport,
    reportId ? { ingestReportId: reportId } : "skip"
  );

  // Convex mutations
  const generateUploadUrl = useMutation(api.ingestReports.generateUploadUrl);
  const createReport = useMutation(api.ingestReports.create);
  const setSite = useMutation(api.ingestReports.setSite);
  const createSite = useMutation(api.sites.create);
  const updateAsset = useMutation(api.ingestReportAssets.update);
  const toggleSOPSelection = useMutation(api.ingestReportAssets.toggleSOPSelection);
  const selectAllAssets = useMutation(api.ingestReportAssets.selectAll);
  const createActualAssets = useMutation(api.ingestReportAssets.createActualAssets);
  const completeReport = useMutation(api.ingestReports.complete);

  // Convex actions
  const processFirstPage = useAction(api.ingestProcessor.processFirstPage);
  const processAllPages = useAction(api.ingestProcessor.processAllPages);

  // Initialize from URL params
  useEffect(() => {
    if (urlStep) {
      const step = parseInt(urlStep);
      if (step >= 1 && step <= 4) {
        setCurrentStep(step);
      }
    }
  }, [urlStep]);

  // Auto-advance based on report status
  useEffect(() => {
    if (report) {
      switch (report.status) {
        case "pending_site_verification":
          if (currentStep < 2) setCurrentStep(2);
          break;
        case "extracting_assets":
        case "pending_asset_review":
          if (currentStep < 3) setCurrentStep(3);
          break;
        case "completed":
          if (currentStep < 4) setCurrentStep(4);
          // If report is completed, also set isComplete state
          setIsComplete(true);
          break;
      }
    }
  }, [report?.status]);

  // Auto-create assets when entering Step 4
  const autoCreateAssets = useCallback(async () => {
    if (!reportId || isComplete || isProcessing) return;

    const selectedAssets = assets?.filter((a) => a.status === "selected_for_sop");
    if (!selectedAssets || selectedAssets.length === 0) return;

    setIsProcessing(true);
    try {
      const newAssetIds = await createActualAssets({ ingestReportId: reportId });
      await completeReport({ id: reportId });
      setCreatedAssetIds(newAssetIds);
      setIsComplete(true);
      toast.success(`Created ${newAssetIds.length} assets successfully!`);
    } catch (error) {
      toast.error("Failed to create assets");
    } finally {
      setIsProcessing(false);
    }
  }, [reportId, assets, isComplete, isProcessing, createActualAssets, completeReport]);

  useEffect(() => {
    if (currentStep === 4 && !isComplete && !isProcessing && assets && assets.some((a) => a.status === "selected_for_sop")) {
      autoCreateAssets();
    }
  }, [currentStep, isComplete, isProcessing, assets, autoCreateAssets]);

  // File upload handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== "application/pdf") {
        toast.error("Please upload a PDF file");
        return;
      }
      if (selectedFile.size > 50 * 1024 * 1024) {
        toast.error("File size must be less than 50MB");
        return;
      }
      setFile(selectedFile);
      setReportName(selectedFile.name.replace(".pdf", ""));
    }
  };

  // Upload and process
  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    try {
      // 1. Get upload URL
      const uploadUrl = await generateUploadUrl();

      // 2. Upload file
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const { storageId } = await response.json();

      // 3. Create report record (estimate pages based on file size)
      const estimatedPages = Math.max(1, Math.floor(file.size / 100000));
      const newReportId = await createReport({
        name: reportName || file.name,
        fileId: storageId,
        fileName: file.name,
        fileSize: file.size,
        totalPages: estimatedPages,
      });

      setReportId(newReportId);
      toast.success("Report uploaded successfully");

      // 4. Start processing first page
      setIsProcessing(true);
      const result = await processFirstPage({ reportId: newReportId });

      if (result.success) {
        toast.success("Address extracted successfully");
        setCurrentStep(2);
      } else {
        toast.error(result.error || "Failed to extract address");
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload report");
    } finally {
      setIsUploading(false);
      setIsProcessing(false);
    }
  };

  // Site verification handlers
  const handleSelectExistingSite = async (siteId: Id<"sites">) => {
    if (!reportId) return;

    try {
      await setSite({
        id: reportId,
        siteId,
        createdFromIngest: false,
      });
      setSelectedSiteId(siteId);
      toast.success("Site linked successfully");
    } catch (error) {
      toast.error("Failed to link site");
    }
  };

  const handleCreateNewSite = async () => {
    if (!reportId || !report?.extractedAddress) return;

    try {
      const siteId = await createSite({
        name: newSiteName || `Site at ${report.extractedAddress.parsed.city}`,
        code: newSiteCode || `ING-${Date.now()}`,
        location: {
          address: report.extractedAddress.parsed.address,
          city: report.extractedAddress.parsed.city,
          state: report.extractedAddress.parsed.state,
          country: report.extractedAddress.parsed.country,
        },
        climateZone: "temperate",
        operationalProfile: {
          throughputTier: "medium",
          operatingHours: "standard",
          peakSeasons: [],
        },
        jurisdictions: [report.extractedAddress.parsed.state, "FEDERAL"],
      });

      await setSite({
        id: reportId,
        siteId,
        createdFromIngest: true,
      });

      setSelectedSiteId(siteId);
      setIsCreatingNewSite(false);
      toast.success("Site created and linked successfully");
    } catch (error) {
      toast.error("Failed to create site");
    }
  };

  const handleProceedToAssets = async () => {
    if (!reportId || !report?.siteId) {
      toast.error("Please select or create a site first");
      return;
    }

    setIsProcessing(true);
    try {
      const result = await processAllPages({ reportId });
      if (result.success) {
        toast.success(`Extracted ${result.assetsExtracted} assets`);
        setCurrentStep(3);
      } else {
        toast.error(result.error || "Failed to extract assets");
      }
    } catch (error) {
      toast.error("Failed to process report");
    } finally {
      setIsProcessing(false);
    }
  };

  // Asset handlers
  const handleToggleAsset = async (assetId: Id<"ingestReportAssets">) => {
    try {
      await toggleSOPSelection({ id: assetId });
    } catch (error) {
      toast.error("Failed to toggle selection");
    }
  };

  const handleSelectAll = async (select: boolean) => {
    if (!reportId) return;
    try {
      await selectAllAssets({ ingestReportId: reportId, select });
      toast.success(select ? "All assets selected" : "All assets deselected");
    } catch (error) {
      toast.error("Failed to update selection");
    }
  };

  const handleUpdateAsset = async (
    assetId: Id<"ingestReportAssets">,
    updates: { finalName?: string; finalEquipmentClass?: string; finalManufacturer?: string }
  ) => {
    try {
      await updateAsset({ id: assetId, ...updates });
      setEditingAssetId(null);
      toast.success("Asset updated");
    } catch (error) {
      toast.error("Failed to update asset");
    }
  };

  // Calculate step validity
  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return !!file && !!reportName;
      case 2:
        return !!report?.siteId;
      case 3:
        const selectedCount = assets?.filter((a) => a.status === "selected_for_sop").length || 0;
        return selectedCount > 0;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const selectedAssetCount = assets?.filter((a) => a.status === "selected_for_sop").length || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/ingest">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Ingest Utility Report</h1>
          <p className="text-muted-foreground">
            Upload a report to automatically extract sites and assets
          </p>
        </div>
      </div>

      {/* Progress Steps */}
      <nav aria-label="Progress">
        <ol className="flex items-center justify-between">
          {STEPS.map((step, index) => (
            <li key={step.id} className="flex items-center">
              <div
                className={cn(
                  "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  step.id < currentStep &&
                    "bg-primary text-primary-foreground",
                  step.id === currentStep &&
                    "bg-primary/10 text-primary border border-primary",
                  step.id > currentStep &&
                    "bg-muted text-muted-foreground"
                )}
              >
                {step.id < currentStep ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <step.icon className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">{step.name}</span>
              </div>
              {index < STEPS.length - 1 && (
                <div
                  className={cn(
                    "mx-2 h-0.5 w-8 sm:w-16",
                    step.id < currentStep ? "bg-primary" : "bg-muted"
                  )}
                />
              )}
            </li>
          ))}
        </ol>
      </nav>

      {/* Step Content */}
      <Card>
        <CardContent className="pt-6">
          {/* Step 1: Upload */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold mb-2">Upload Utility Report</h2>
                <p className="text-sm text-muted-foreground">
                  Upload a PDF utility report. The first page should contain the site address,
                  and subsequent pages should describe one or more pieces of equipment.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="file">PDF Report</Label>
                  <div className="mt-2">
                    <label
                      htmlFor="file"
                      className={cn(
                        "flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-lg cursor-pointer",
                        "hover:bg-muted/50 transition-colors",
                        file ? "border-primary bg-primary/5" : "border-muted-foreground/25"
                      )}
                    >
                      {file ? (
                        <div className="text-center">
                          <FileInput className="mx-auto h-10 w-10 text-primary mb-2" />
                          <p className="font-medium">{file.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                          <p className="text-sm text-muted-foreground">
                            Click to upload or drag and drop
                          </p>
                          <p className="text-xs text-muted-foreground">PDF up to 50MB</p>
                        </div>
                      )}
                      <input
                        id="file"
                        type="file"
                        accept=".pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {file && (
                  <div>
                    <Label htmlFor="name">Report Name</Label>
                    <Input
                      id="name"
                      value={reportName}
                      onChange={(e) => setReportName(e.target.value)}
                      placeholder="Enter a name for this report"
                      className="mt-2"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Site Verification */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold mb-2">Verify Site Information</h2>
                <p className="text-sm text-muted-foreground">
                  We extracted the following address from your report. Link it to an existing site or create a new one.
                </p>
              </div>

              {report?.extractedAddress && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-3">
                      <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="font-medium">Extracted Address</p>
                        <p className="text-sm text-muted-foreground">
                          {report.extractedAddress.parsed.address}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {report.extractedAddress.parsed.city}, {report.extractedAddress.parsed.state}{" "}
                          {report.extractedAddress.parsed.zipCode}
                        </p>
                        <Badge variant="outline" className="mt-2">
                          Confidence: {Math.round(report.extractedAddress.confidence * 100)}%
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {report?.siteId ? (
                <Card className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                      <Check className="h-5 w-5" />
                      <span className="font-medium">
                        Site linked: {report.site?.name || "Unknown"}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {!isCreatingNewSite ? (
                    <>
                      <div>
                        <Label>Select Existing Site</Label>
                        <Select onValueChange={(value) => handleSelectExistingSite(value as Id<"sites">)}>
                          <SelectTrigger className="mt-2">
                            <SelectValue placeholder="Choose a site..." />
                          </SelectTrigger>
                          <SelectContent>
                            {sites?.map((site) => (
                              <SelectItem key={site._id} value={site._id}>
                                {site.name} - {site.location.city}, {site.location.state}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex-1 border-t" />
                        <span className="text-sm text-muted-foreground">or</span>
                        <div className="flex-1 border-t" />
                      </div>

                      <Button
                        variant="outline"
                        onClick={() => setIsCreatingNewSite(true)}
                        className="w-full"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Create New Site
                      </Button>
                    </>
                  ) : (
                    <div className="space-y-4 p-4 border rounded-lg">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium">Create New Site</h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setIsCreatingNewSite(false)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <Label htmlFor="siteName">Site Name</Label>
                          <Input
                            id="siteName"
                            value={newSiteName}
                            onChange={(e) => setNewSiteName(e.target.value)}
                            placeholder={`Site at ${report?.extractedAddress?.parsed.city || "..."}`}
                            className="mt-2"
                          />
                        </div>
                        <div>
                          <Label htmlFor="siteCode">Site Code</Label>
                          <Input
                            id="siteCode"
                            value={newSiteCode}
                            onChange={(e) => setNewSiteCode(e.target.value)}
                            placeholder={`ING-${Date.now().toString().slice(-6)}`}
                            className="mt-2"
                          />
                        </div>
                      </div>

                      <Button onClick={handleCreateNewSite} className="w-full">
                        Create Site
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Review Assets */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold mb-1">Review Extracted Assets</h2>
                  <p className="text-sm text-muted-foreground">
                    Select assets for SOP generation. You can edit the details before proceeding.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={selectedAssetCount > 0 ? "default" : "outline"}>
                    {selectedAssetCount} selected
                  </Badge>
                  {assets && assets.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSelectAll(selectedAssetCount !== assets.length)}
                    >
                      {selectedAssetCount === assets.length ? "Deselect All" : "Select All"}
                    </Button>
                  )}
                </div>
              </div>

              {report?.status === "extracting_assets" && (
                <Card className="bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200 dark:border-yellow-800">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <Loader2 className="h-5 w-5 animate-spin text-yellow-600" />
                      <div>
                        <p className="font-medium text-yellow-700 dark:text-yellow-300">
                          Extracting assets...
                        </p>
                        <p className="text-sm text-yellow-600 dark:text-yellow-400">
                          Page {report.progress.currentPage} of {report.progress.totalPages}
                        </p>
                        <Progress
                          value={(report.progress.currentPage / report.progress.totalPages) * 100}
                          className="mt-2 h-2"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {assets && assets.length > 0 ? (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Select</TableHead>
                        <TableHead className="w-16">Page</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Equipment Class</TableHead>
                        <TableHead>Manufacturer</TableHead>
                        <TableHead className="w-24">Confidence</TableHead>
                        <TableHead className="w-16">Edit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assets.map((asset) => (
                        <TableRow key={asset._id}>
                          <TableCell>
                            <Checkbox
                              checked={asset.status === "selected_for_sop"}
                              onCheckedChange={() => handleToggleAsset(asset._id)}
                            />
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {asset.pageNumber}
                          </TableCell>
                          <TableCell>
                            {editingAssetId === asset._id ? (
                              <Input
                                defaultValue={asset.finalName || asset.suggestedName}
                                onBlur={(e) =>
                                  handleUpdateAsset(asset._id, { finalName: e.target.value })
                                }
                                className="h-8"
                              />
                            ) : (
                              <span>{asset.finalName || asset.suggestedName}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {editingAssetId === asset._id ? (
                              <Select
                                defaultValue={asset.finalEquipmentClass || asset.suggestedEquipmentClass}
                                onValueChange={(value) =>
                                  handleUpdateAsset(asset._id, { finalEquipmentClass: value })
                                }
                              >
                                <SelectTrigger className="h-8">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {EQUIPMENT_CLASSES.map((cls) => (
                                    <SelectItem key={cls.value} value={cls.value}>
                                      {cls.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge variant="outline">
                                {EQUIPMENT_CLASSES.find(
                                  (c) =>
                                    c.value ===
                                    (asset.finalEquipmentClass || asset.suggestedEquipmentClass)
                                )?.label || asset.suggestedEquipmentClass}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {editingAssetId === asset._id ? (
                              <Input
                                defaultValue={asset.finalManufacturer || asset.suggestedManufacturer}
                                onBlur={(e) =>
                                  handleUpdateAsset(asset._id, { finalManufacturer: e.target.value })
                                }
                                className="h-8"
                              />
                            ) : (
                              <span>{asset.finalManufacturer || asset.suggestedManufacturer}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                asset.classificationConfidence > 0.7
                                  ? "default"
                                  : asset.classificationConfidence > 0.4
                                  ? "secondary"
                                  : "outline"
                              }
                            >
                              {Math.round(asset.classificationConfidence * 100)}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setEditingAssetId(
                                  editingAssetId === asset._id ? null : asset._id
                                )
                              }
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <Card>
                  <CardContent className="py-8 text-center">
                    <Boxes className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">
                      No assets extracted yet. Processing may still be in progress.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Step 4: Generate SOPs */}
          {currentStep === 4 && (
            <div className="space-y-6">
              {isProcessing ? (
                /* Loading State */
                <div className="text-center py-12">
                  <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary mb-4" />
                  <h2 className="text-lg font-semibold mb-2">Creating Assets...</h2>
                  <p className="text-sm text-muted-foreground">
                    Please wait while we create your assets and link them to the site.
                  </p>
                </div>
              ) : isComplete ? (
                /* Success Summary View */
                <>
                  <div className="text-center py-4">
                    <div className="mx-auto w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                      <Check className="h-6 w-6 text-green-600 dark:text-green-400" />
                    </div>
                    <h2 className="text-lg font-semibold mb-2">Assets Created Successfully!</h2>
                    <p className="text-sm text-muted-foreground">
                      {createdAssetIds.length} asset{createdAssetIds.length !== 1 ? "s" : ""} have been created and linked to{" "}
                      <span className="font-medium">{report?.site?.name}</span>
                    </p>
                  </div>

                  {/* Created assets with SOP generation links */}
                  <div className="space-y-3">
                    <Label>Generate SOPs for Your Assets</Label>
                    {assets
                      ?.filter((a) => a.status === "asset_created" && a.createdAssetId)
                      .map((asset) => (
                        <Card key={asset._id} className="border-green-200 dark:border-green-800">
                          <CardContent className="py-4">
                            <div className="flex items-center justify-between gap-4">
                              <div className="min-w-0 flex-1">
                                <p className="font-medium truncate">
                                  {asset.finalName || asset.suggestedName}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {EQUIPMENT_CLASSES.find(
                                    (c) =>
                                      c.value ===
                                      (asset.finalEquipmentClass || asset.suggestedEquipmentClass)
                                  )?.label}{" "}
                                  • {asset.finalManufacturer || asset.suggestedManufacturer}
                                </p>
                              </div>
                              <Button asChild size="sm">
                                <Link
                                  href={`/sops/generate?siteId=${report?.siteId}&assetId=${asset.createdAssetId}`}
                                >
                                  <Sparkles className="mr-2 h-4 w-4" />
                                  Generate SOP
                                </Link>
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>

                  {/* Generate All button */}
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => toast.info("Currently disabled for performance")}
                  >
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate All SOPs
                  </Button>

                  {/* Navigation links */}
                  <div className="flex flex-col gap-3 pt-4 border-t">
                    <Button variant="outline" asChild className="w-full">
                      <Link href={`/sites/${report?.siteId}`}>
                        <Building2 className="mr-2 h-4 w-4" />
                        View Site Details
                      </Link>
                    </Button>
                    <Button variant="outline" asChild className="w-full">
                      <Link href="/assets">
                        <Boxes className="mr-2 h-4 w-4" />
                        View All Assets
                      </Link>
                    </Button>
                    <Button variant="ghost" asChild className="w-full">
                      <Link href="/ingest">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Ingest Reports
                      </Link>
                    </Button>
                  </div>
                </>
              ) : (
                /* Fallback - waiting for auto-create */
                <div className="text-center py-12">
                  <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary mb-4" />
                  <h2 className="text-lg font-semibold mb-2">Preparing...</h2>
                  <p className="text-sm text-muted-foreground">
                    Setting up asset creation.
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
          disabled={currentStep === 1}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        {currentStep < 4 ? (
          <Button
            onClick={() => {
              if (currentStep === 1) {
                handleUpload();
              } else if (currentStep === 2) {
                handleProceedToAssets();
              } else {
                setCurrentStep((s) => s + 1);
              }
            }}
            disabled={
              !canProceed() ||
              isUploading ||
              isProcessing ||
              (currentStep === 2 && !report?.siteId)
            }
          >
            {isUploading || isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {currentStep === 1 ? "Upload & Extract" : "Next"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
