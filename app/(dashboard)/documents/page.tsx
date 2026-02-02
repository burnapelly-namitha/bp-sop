"use client";

import { useState } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FileText,
  Upload,
  Search,
  Filter,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  Trash2,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Id, Doc } from "@/convex/_generated/dataModel";

type DocumentType = "oem_manual" | "regulation" | "site_procedure" | "training";

const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: "oem_manual", label: "OEM Manual" },
  { value: "regulation", label: "Regulation" },
  { value: "site_procedure", label: "Site Procedure" },
  { value: "training", label: "Training Material" },
];

const EQUIPMENT_CLASSES = [
  "fuel_dispenser",
  "underground_storage_tank",
  "pump",
  "canopy",
  "electrical_panel",
  "hvac",
  "pos_system",
  "lighting",
  "safety_equipment",
];

export default function DocumentsPage() {
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const documents = useQuery(api.documents.list, {
    type: typeFilter !== "all" ? typeFilter : undefined,
    processingStatus: statusFilter !== "all" ? statusFilter : undefined,
  });

  const filteredDocuments = documents?.filter((doc: Doc<"documents">) => {
    if (
      searchQuery &&
      !doc.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const statusConfig = {
    pending: {
      icon: Clock,
      color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
      label: "Pending",
    },
    processing: {
      icon: Loader2,
      color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
      label: "Processing",
    },
    completed: {
      icon: CheckCircle,
      color: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
      label: "Completed",
    },
    failed: {
      icon: AlertCircle,
      color: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
      label: "Failed",
    },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground">
            Manage OEM manuals, regulations, and reference documents
          </p>
        </div>
        <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
          <DialogTrigger asChild>
            <Button>
              <Upload className="mr-2 h-4 w-4" />
              Upload Document
            </Button>
          </DialogTrigger>
          {isUploadOpen && <UploadDialog onClose={() => setIsUploadOpen(false)} />}
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search documents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {DOCUMENT_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Document List */}
      {documents === undefined ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : filteredDocuments && filteredDocuments.length > 0 ? (
        <div className="space-y-4">
          {filteredDocuments.map((doc: Doc<"documents">) => {
            const status = statusConfig[doc.processingStatus as keyof typeof statusConfig];
            const StatusIcon = status?.icon || Clock;

            return (
              <Card key={doc._id} className="hover:bg-muted/50 transition-colors">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                        <FileText className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-medium">{doc.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {doc.type.replace("_", " ")} • {doc.manufacturer || "N/A"} •{" "}
                          {(doc.fileSize / 1024 / 1024).toFixed(2)} MB
                        </p>
                        <div className="flex gap-1 mt-1">
                          {doc.equipmentClasses.slice(0, 3).map((ec) => (
                            <Badge key={ec} variant="outline" className="text-xs">
                              {ec.replace("_", " ")}
                            </Badge>
                          ))}
                          {doc.equipmentClasses.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{doc.equipmentClasses.length - 3}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {doc.chunkCount && (
                        <span className="text-sm text-muted-foreground">
                          {doc.chunkCount} chunks
                        </span>
                      )}
                      <Badge className={cn(status?.color)}>
                        <StatusIcon
                          className={cn(
                            "mr-1 h-3 w-3",
                            doc.processingStatus === "processing" && "animate-spin"
                          )}
                        />
                        {status?.label}
                      </Badge>
                      <div className="flex gap-2">
                        <ViewDocumentButton documentId={doc._id} />
                        <DeleteDocumentButton documentId={doc._id} />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">No Documents Found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery || typeFilter !== "all" || statusFilter !== "all"
                ? "No documents match your filters"
                : "Upload your first document to get started"}
            </p>
            <Button onClick={() => setIsUploadOpen(true)}>
              <Upload className="mr-2 h-4 w-4" />
              Upload Document
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function UploadDialog({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<DocumentType>("oem_manual");
  const [manufacturer, setManufacturer] = useState("");
  const [equipmentClasses, setEquipmentClasses] = useState<string[]>([]);
  const [version, setVersion] = useState("1.0");
  const [effectiveDate, setEffectiveDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [isUploading, setIsUploading] = useState(false);

  const generateUploadUrl = useMutation(api.documents.generateUploadUrl);
  const createDocument = useMutation(api.documents.create);
  const processDocument = useAction(api.generation.documentProcessor.processDocument);

  const resetForm = () => {
    setFile(null);
    setName("");
    setType("oem_manual");
    setManufacturer("");
    setEquipmentClasses([]);
    setVersion("1.0");
    setEffectiveDate(new Date().toISOString().split("T")[0]);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (!name) {
        setName(selectedFile.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleEquipmentClassToggle = (ec: string) => {
    setEquipmentClasses((prev) =>
      prev.includes(ec) ? prev.filter((e) => e !== ec) : [...prev, ec]
    );
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    try {
      // Get upload URL
      const uploadUrl = await generateUploadUrl();

      // Upload file
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const { storageId } = await response.json();

      // Create document record
      const documentId = await createDocument({
        type,
        name,
        manufacturer: manufacturer || undefined,
        equipmentClasses,
        version,
        effectiveDate,
        fileId: storageId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      });

      // Trigger document processing in the background
      processDocument({ documentId }).catch((error) => {
        console.error("Document processing failed:", error);
      });

      handleClose();
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload document. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Upload Document</DialogTitle>
        <DialogDescription>
          Upload OEM manuals, regulations, or other reference documents for SOP
          generation.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 py-4">
        {/* File Input */}
        <div className="space-y-2">
          <Label htmlFor="file">Document File</Label>
          <div className="relative border-2 border-dashed rounded-lg p-6 text-center">
            {file ? (
              <div className="space-y-2">
                <FileText className="h-8 w-8 mx-auto text-primary" />
                <p className="font-medium">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFile(null)}
                >
                  Remove
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                <p className="text-muted-foreground">
                  Drag and drop or click to upload
                </p>
                <p className="text-xs text-muted-foreground">
                  PDF, DOC, DOCX up to 50MB
                </p>
              </div>
            )}
            <Input
              id="file"
              type="file"
              accept=".pdf,.doc,.docx"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileChange}
            />
          </div>
        </div>

        {/* Document Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Document Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter document name"
          />
        </div>

        {/* Type and Manufacturer */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Document Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as DocumentType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DOCUMENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="manufacturer">Manufacturer</Label>
            <Input
              id="manufacturer"
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
              placeholder="e.g., Gilbarco, Wayne"
            />
          </div>
        </div>

        {/* Equipment Classes */}
        <div className="space-y-2">
          <Label>Applicable Equipment Classes</Label>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_CLASSES.map((ec) => (
              <Badge
                key={ec}
                variant={equipmentClasses.includes(ec) ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => handleEquipmentClassToggle(ec)}
              >
                {ec.replace("_", " ")}
              </Badge>
            ))}
          </div>
        </div>

        {/* Version and Date */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="version">Version</Label>
            <Input
              id="version"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="1.0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="effectiveDate">Effective Date</Label>
            <Input
              id="effectiveDate"
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={handleClose}>
          Cancel
        </Button>
        <Button
          onClick={handleUpload}
          disabled={!file || !name || equipmentClasses.length === 0 || isUploading}
        >
          {isUploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Upload Document
            </>
          )}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function ViewDocumentButton({ documentId }: { documentId: Id<"documents"> }) {
  const documentWithUrl = useQuery(api.documents.getWithUrl, { id: documentId });

  const handleView = () => {
    if (documentWithUrl?.url) {
      window.open(documentWithUrl.url, "_blank");
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleView}
      disabled={!documentWithUrl?.url}
    >
      <Eye className="h-4 w-4" />
    </Button>
  );
}

function DeleteDocumentButton({ documentId }: { documentId: Id<"documents"> }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteDocument = useMutation(api.documents.remove);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this document?")) return;

    setIsDeleting(true);
    try {
      await deleteDocument({ id: documentId });
    } catch (error) {
      console.error("Delete error:", error);
      alert("Failed to delete document.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleDelete}
      disabled={isDeleting}
    >
      {isDeleting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Trash2 className="h-4 w-4 text-destructive" />
      )}
    </Button>
  );
}
