"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  FileText, 
  Plus, 
  Upload, 
  Download, 
  ExternalLink, 
  Building2, 
  Wrench,
  BookOpen,
  Search,
  Filter
} from "lucide-react"

// Placeholder documentation data
const oemDocuments = [
  {
    id: "1",
    name: "Gilbarco Encore 700 S - Installation Manual",
    type: "Installation Manual",
    manufacturer: "Gilbarco Veeder-Root",
    model: "Encore 700 S",
    version: "Rev 3.2",
    uploadedAt: "2024-06-15",
    fileSize: "4.2 MB",
  },
  {
    id: "2",
    name: "Gilbarco Encore 700 S - Service Manual",
    type: "Service Manual",
    manufacturer: "Gilbarco Veeder-Root",
    model: "Encore 700 S",
    version: "Rev 2.8",
    uploadedAt: "2024-05-20",
    fileSize: "8.7 MB",
  },
  {
    id: "3",
    name: "Wayne Ovation - Parts Catalog",
    type: "Parts Catalog",
    manufacturer: "Wayne Fueling Systems",
    model: "Ovation",
    version: "2024 Edition",
    uploadedAt: "2024-03-10",
    fileSize: "12.3 MB",
  },
  {
    id: "4",
    name: "Tokheim Quantium - Technical Specifications",
    type: "Technical Specs",
    manufacturer: "Tokheim",
    model: "Quantium 510",
    version: "Rev 1.5",
    uploadedAt: "2024-01-22",
    fileSize: "2.1 MB",
  },
]

const operatorDocuments = [
  {
    id: "5",
    name: "BP Fuel Dispenser Maintenance SOP",
    type: "SOP",
    category: "Maintenance",
    version: "v2.4",
    uploadedAt: "2024-08-01",
    fileSize: "1.8 MB",
  },
  {
    id: "6",
    name: "Emergency Shutdown Procedures",
    type: "Safety Procedure",
    category: "Safety",
    version: "v3.0",
    uploadedAt: "2024-07-15",
    fileSize: "0.9 MB",
  },
  {
    id: "7",
    name: "Leak Detection Response Protocol",
    type: "Safety Procedure",
    category: "Safety",
    version: "v2.1",
    uploadedAt: "2024-06-30",
    fileSize: "1.2 MB",
  },
  {
    id: "8",
    name: "Quarterly Inspection Checklist",
    type: "Checklist",
    category: "Compliance",
    version: "v1.8",
    uploadedAt: "2024-05-10",
    fileSize: "0.5 MB",
  },
  {
    id: "9",
    name: "Pump Calibration Procedure",
    type: "SOP",
    category: "Maintenance",
    version: "v2.0",
    uploadedAt: "2024-04-25",
    fileSize: "2.3 MB",
  },
]

export default function DocumentationPage() {
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  const getTypeBadgeVariant = (type: string): "outline" | "secondary" | "destructive" | "default" => {
    switch (type) {
      case "Service Manual":
      case "Installation Manual":
        return "default"
      case "SOP":
        return "secondary"
      case "Safety Procedure":
        return "destructive"
      default:
        return "outline"
    }
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <BookOpen className="h-8 w-8" />
              Documentation
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage OEM manuals, operator SOPs, and maintenance documentation
            </p>
          </div>
          <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Upload className="h-4 w-4 mr-2" />
                Upload Document
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Upload Document</DialogTitle>
                <DialogDescription>
                  Add a new OEM manual or operator document to the library.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="docName">Document Name *</Label>
                  <Input
                    id="docName"
                    placeholder="e.g., Gilbarco Encore 700 - Service Manual"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="docType">Document Type</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="service-manual">Service Manual</SelectItem>
                      <SelectItem value="installation-manual">Installation Manual</SelectItem>
                      <SelectItem value="parts-catalog">Parts Catalog</SelectItem>
                      <SelectItem value="tech-specs">Technical Specifications</SelectItem>
                      <SelectItem value="sop">SOP</SelectItem>
                      <SelectItem value="safety">Safety Procedure</SelectItem>
                      <SelectItem value="checklist">Checklist</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="file">File</Label>
                  <Input id="file" type="file" accept=".pdf,.doc,.docx" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsUploadDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => setIsUploadDialogOpen(false)}>
                  Upload
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search Bar */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search documents..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for OEM vs Operator Docs */}
      <Tabs defaultValue="oem" className="space-y-4">
        <TabsList>
          <TabsTrigger value="oem" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            OEM Manuals
          </TabsTrigger>
          <TabsTrigger value="operator" className="flex items-center gap-2">
            <Wrench className="h-4 w-4" />
            Operator Documents
          </TabsTrigger>
        </TabsList>

        {/* OEM Documents Tab */}
        <TabsContent value="oem">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                OEM Manuals & Documentation
              </CardTitle>
              <CardDescription>
                Manufacturer-provided service manuals, installation guides, and parts catalogs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Manufacturer</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {oemDocuments.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          {doc.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getTypeBadgeVariant(doc.type)}>
                          {doc.type}
                        </Badge>
                      </TableCell>
                      <TableCell>{doc.manufacturer}</TableCell>
                      <TableCell>{doc.model}</TableCell>
                      <TableCell className="font-mono text-sm">{doc.version}</TableCell>
                      <TableCell className="text-muted-foreground">{doc.fileSize}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="sm">
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Operator Documents Tab */}
        <TabsContent value="operator">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5" />
                Operator Documents & SOPs
              </CardTitle>
              <CardDescription>
                Internal standard operating procedures, safety protocols, and compliance checklists
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {operatorDocuments.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          {doc.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getTypeBadgeVariant(doc.type)}>
                          {doc.type}
                        </Badge>
                      </TableCell>
                      <TableCell>{doc.category}</TableCell>
                      <TableCell className="font-mono text-sm">{doc.version}</TableCell>
                      <TableCell className="text-muted-foreground">{doc.uploadedAt}</TableCell>
                      <TableCell className="text-muted-foreground">{doc.fileSize}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="sm">
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
