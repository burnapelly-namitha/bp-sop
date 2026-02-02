"use client"

import { use } from "react"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  ArrowLeft, 
  Package, 
  FileText, 
  Activity, 
  Gauge, 
  Clock, 
  AlertTriangle,
  Thermometer,
  Zap,
  Droplet,
  Settings,
  Calendar,
  Building2,
  Loader2
} from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

interface PageProps {
  params: Promise<{ id: string }>
}

export default function AssetDetailPage({ params }: PageProps) {
  const { id } = use(params)
  const asset = useQuery(api.inventoryItems.get, { 
    id: id as Id<"inventory_items"> 
  })

  if (asset === undefined) {
    return (
      <div className="container mx-auto py-8 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (asset === null) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center py-12">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Asset not found</h3>
          <p className="text-muted-foreground mb-4">
            The asset you&apos;re looking for doesn&apos;t exist.
          </p>
          <Link href="/asset-catalog">
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Asset Catalog
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const handleGenerateSOP = () => {
    toast.success(`Generating SOP for "${asset.name}"...`, {
      description: "This feature will pull together SOPs for part replacement.",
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

  const getRiskBadgeVariant = (risk: string | undefined) => {
    switch (risk) {
      case "low": return "outline"
      case "medium": return "secondary"
      case "high": return "destructive"
      default: return "outline"
    }
  }

  const getProgressColor = (value: number, max: number) => {
    const percent = (value / max) * 100
    if (percent >= 90) return "bg-red-500"
    if (percent >= 75) return "bg-yellow-500"
    return "bg-green-500"
  }

  const formatNumber = (num: number | undefined) => {
    if (num === undefined) return "—"
    return num.toLocaleString()
  }

  return (
    <div className="container mx-auto py-8">
      {/* Header */}
      <div className="mb-8">
        <Link href="/asset-catalog" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Asset Catalog
        </Link>
        
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className={`h-3 w-3 rounded-full ${getStatusColor(asset.status)}`} />
              <h1 className="text-3xl font-bold tracking-tight">{asset.name}</h1>
            </div>
            <div className="flex items-center gap-4 text-muted-foreground">
              <span className="font-mono">{asset.partNumber}</span>
              {asset.riskLevel && (
                <Badge variant={getRiskBadgeVariant(asset.riskLevel) as "outline" | "secondary" | "destructive"}>
                  {asset.riskLevel.toUpperCase()} RISK
                </Badge>
              )}
              {asset.category && <span>{asset.category}</span>}
              {asset.location && <span>• {asset.location}</span>}
            </div>
          </div>
          <Button onClick={handleGenerateSOP} size="lg">
            <FileText className="h-4 w-4 mr-2" />
            Generate SOP
          </Button>
        </div>
      </div>

      {/* Asset Info Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Asset Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-sm text-muted-foreground">Manufacturer</p>
              <p className="font-medium">{asset.manufacturer || "—"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Model</p>
              <p className="font-medium">{asset.model || "—"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Serial Number</p>
              <p className="font-medium font-mono">{asset.serialNumber || "—"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Install Date</p>
              <p className="font-medium">{asset.installDate || "—"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-6">
        
        {/* OEM Metrics Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Settings className="h-5 w-5" />
              OEM Metrics
            </CardTitle>
            <CardDescription>Usage-based maintenance thresholds</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Operating Hours */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Operating Hours
                </span>
                <span>{formatNumber(asset.operatingHours)} / {formatNumber(asset.maxOperatingHours)}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full ${getProgressColor(asset.operatingHours || 0, asset.maxOperatingHours || 1)}`}
                  style={{ width: `${Math.min(((asset.operatingHours || 0) / (asset.maxOperatingHours || 1)) * 100, 100)}%` }}
                />
              </div>
            </div>

            {/* Cycles */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="flex items-center gap-1">
                  <Activity className="h-3 w-3" />
                  Start/Stop Cycles
                </span>
                <span>{formatNumber(asset.cycles)} / {formatNumber(asset.maxCycles)}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full ${getProgressColor(asset.cycles || 0, asset.maxCycles || 1)}`}
                  style={{ width: `${Math.min(((asset.cycles || 0) / (asset.maxCycles || 1)) * 100, 100)}%` }}
                />
              </div>
            </div>

            {/* Throughput */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="flex items-center gap-1">
                  <Droplet className="h-3 w-3" />
                  Throughput (Liters)
                </span>
                <span>{formatNumber(asset.throughputLiters)} / {formatNumber(asset.maxThroughputLiters)}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full ${getProgressColor(asset.throughputLiters || 0, asset.maxThroughputLiters || 1)}`}
                  style={{ width: `${Math.min(((asset.throughputLiters || 0) / (asset.maxThroughputLiters || 1)) * 100, 100)}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Operator Metrics Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Gauge className="h-5 w-5" />
              Operator Metrics
            </CardTitle>
            <CardDescription>Reliability and maintenance tracking</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <p className="text-2xl font-bold">{formatNumber(asset.mtbf)}</p>
                <p className="text-xs text-muted-foreground">MTBF (hours)</p>
                <p className="text-xs text-muted-foreground mt-1">Mean Time Between Failures</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <p className="text-2xl font-bold">{formatNumber(asset.mtbr)}</p>
                <p className="text-xs text-muted-foreground">MTBR (hours)</p>
                <p className="text-xs text-muted-foreground mt-1">Mean Time Between Repairs</p>
              </div>
            </div>
            
            <Separator />
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Last Service
                </p>
                <p className="font-medium">{asset.lastServiceDate || "—"}</p>
              </div>
              <div>
                <p className="text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Next Service
                </p>
                <p className="font-medium">{asset.nextServiceDate || "—"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Condition Indicators Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="h-5 w-5" />
              Condition Indicators
            </CardTitle>
            <CardDescription>Real-time condition monitoring</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 border rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Vibration</span>
                </div>
                <p className="text-xl font-bold">{asset.vibrationLevel ?? "—"}</p>
                <p className="text-xs text-muted-foreground">0-100 scale</p>
              </div>
              <div className="p-3 border rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Thermometer className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Temperature</span>
                </div>
                <p className="text-xl font-bold">{asset.temperatureCelsius ?? "—"}°C</p>
                <p className="text-xs text-muted-foreground">Operating temp</p>
              </div>
              <div className="p-3 border rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Gauge className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Flow Efficiency</span>
                </div>
                <p className="text-xl font-bold">{asset.flowEfficiency ?? "—"}%</p>
                <p className="text-xs text-muted-foreground">vs. rated flow</p>
              </div>
              <div className="p-3 border rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Zap className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Motor Current</span>
                </div>
                <p className="text-xl font-bold">{asset.motorCurrentDraw ?? "—"}A</p>
                <p className="text-xs text-muted-foreground">Draw (amps)</p>
              </div>
            </div>
            
            {asset.leakDetected && (
              <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-600 dark:text-red-400">
                <AlertTriangle className="h-4 w-4" />
                <span className="text-sm font-medium">Leak Detected</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Maintenance Hierarchy */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Maintenance Priority Hierarchy
          </CardTitle>
          <CardDescription>Best practice for fuel pump maintenance decisions</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center text-sm font-bold">1</span>
              <div>
                <p className="font-medium">Safety & Regulatory Requirements</p>
                <p className="text-sm text-muted-foreground">Mandatory compliance intervals for leak prevention, emissions, and safety</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-sm font-bold">2</span>
              <div>
                <p className="font-medium">OEM &quot;Do Not Exceed&quot; Limits</p>
                <p className="text-sm text-muted-foreground">Maximum operating hours, cycles, or throughput before mandatory service</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-yellow-500 text-white flex items-center justify-center text-sm font-bold">3</span>
              <div>
                <p className="font-medium">Condition-Based Triggers</p>
                <p className="text-sm text-muted-foreground">Vibration, temperature, flow efficiency, motor current anomalies</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">4</span>
              <div>
                <p className="font-medium">Historical Failure Data</p>
                <p className="text-sm text-muted-foreground">MTBF and MTBR trends from fleet-level tracking</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold">5</span>
              <div>
                <p className="font-medium">Cost Optimization</p>
                <p className="text-sm text-muted-foreground">Balance maintenance costs against downtime and risk</p>
              </div>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
