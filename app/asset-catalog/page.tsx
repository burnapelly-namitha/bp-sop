"use client"

import { useState } from "react"
import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Package, Plus, FileText, Loader2, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

// Type definition for inventory items
interface InventoryItem {
  _id: Id<"inventory_items">
  _creationTime: number
  name: string
  partNumber: string
  category?: string
  location?: string
  status?: "operational" | "warning" | "critical" | "offline"
  riskLevel?: "low" | "medium" | "high"
  createdAt: number
  updatedAt: number
}

export default function AssetCatalogPage() {
  const inventoryItems = useQuery(api.inventoryItems.list)
  const createItem = useMutation(api.inventoryItems.create)

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    partNumber: "",
    category: "",
    location: "",
  })

  const handleAddItem = async () => {
    if (!formData.name || !formData.partNumber) {
      toast.error("Name and Part Number are required")
      return
    }

    setIsSubmitting(true)
    try {
      await createItem({
        name: formData.name,
        partNumber: formData.partNumber,
        category: formData.category || undefined,
        location: formData.location || undefined,
      })
      toast.success("Asset added successfully")
      setFormData({ name: "", partNumber: "", category: "", location: "" })
      setIsAddDialogOpen(false)
    } catch (error) {
      toast.error("Failed to add asset")
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGenerateSOP = (itemId: Id<"inventory_items">, itemName: string) => {
    toast.success(`Generating SOP for "${itemName}"...`, {
      description: "This feature will be implemented to pull together SOPs for part replacement.",
      duration: 5000,
    })
  }

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "operational": return "bg-green-500"
      case "warning": return "bg-yellow-500"
      case "critical": return "bg-red-500"
      case "offline": return "bg-gray-500"
      default: return "bg-gray-400"
    }
  }

  const getRiskBadgeVariant = (risk: string | undefined): "outline" | "secondary" | "destructive" => {
    switch (risk) {
      case "low": return "outline"
      case "medium": return "secondary"
      case "high": return "destructive"
      default: return "outline"
    }
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <Package className="h-8 w-8" />
              Asset Catalog
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage assets and generate Standard Operating Procedures for replacements
            </p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Asset
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Asset</DialogTitle>
                <DialogDescription>
                  Enter the details for the new asset.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Hydraulic Pump Motor"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="partNumber">Part Number *</Label>
                  <Input
                    id="partNumber"
                    placeholder="e.g., HP-2024-001"
                    value={formData.partNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, partNumber: e.target.value })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    placeholder="e.g., Fuel Dispenser"
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="e.g., Station A, Pump 3"
                    value={formData.location}
                    onChange={(e) =>
                      setFormData({ ...formData, location: e.target.value })
                    }
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleAddItem} disabled={isSubmitting}>
                  {isSubmitting && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  Add Asset
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Asset List
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!inventoryItems ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : inventoryItems.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No assets yet</h3>
              <p className="text-muted-foreground mb-4">
                Add your first asset to get started.
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Asset
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Part Number</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventoryItems.map((item: InventoryItem) => (
                  <TableRow key={item._id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={`h-2.5 w-2.5 rounded-full ${getStatusColor(item.status)}`} />
                        <span className="text-sm capitalize">{item.status || "unknown"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      <Link 
                        href={`/asset-catalog/${item._id}`}
                        className="hover:underline flex items-center gap-1"
                      >
                        {item.name}
                        <ExternalLink className="h-3 w-3 text-muted-foreground" />
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{item.partNumber}</Badge>
                    </TableCell>
                    <TableCell>
                      {item.riskLevel && (
                        <Badge variant={getRiskBadgeVariant(item.riskLevel)}>
                          {item.riskLevel.toUpperCase()}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{item.category || "—"}</TableCell>
                    <TableCell>{item.location || "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/asset-catalog/${item._id}`}>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          onClick={() => handleGenerateSOP(item._id, item.name)}
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Generate SOP
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
