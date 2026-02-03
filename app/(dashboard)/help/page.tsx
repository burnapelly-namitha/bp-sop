"use client";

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Building2,
  Boxes,
  FileText,
  FolderOpen,
  Sparkles,
  ClipboardCheck,
  Brain,
  Zap,
  Shield,
  Target,
  CheckCircle,
  ArrowRight,
  BookOpen,
  Upload,
  Search,
  GitBranch,
  Bot,
  Lightbulb,
  TrendingUp,
  Globe,
  Users,
  Clock,
  AlertTriangle,
  FileCheck,
} from "lucide-react";

export default function HelpPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Help & Guide</h1>
          <p className="text-muted-foreground">
            Learn how to get the most out of SOP Command Center
          </p>
        </div>
      </div>

      {/* Value Proposition Banner */}
      <Card className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-green-200 dark:border-green-800">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-6 items-center">
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-green-800 dark:text-green-200 mb-2">
                AI-Powered SOP Generation for Fuel Retail Operations
              </h2>
              <p className="text-green-700 dark:text-green-300 mb-4">
                Transform your maintenance documentation with intelligent, context-aware
                Standard Operating Procedures that incorporate OEM specifications,
                regulatory requirements, and site-specific conditions.
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                  <Zap className="h-3 w-3 mr-1" />
                  5 AI Agents
                </Badge>
                <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                  <Shield className="h-3 w-3 mr-1" />
                  Safety-First Design
                </Badge>
                <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                  <Target className="h-3 w-3 mr-1" />
                  Regulatory Compliant
                </Badge>
              </div>
            </div>
            <div className="flex gap-3">
              <Button asChild>
                <Link href="/sops/generate">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Your First SOP
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs defaultValue="getting-started" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-6 h-auto gap-1">
          <TabsTrigger value="getting-started" className="text-xs md:text-sm">Getting Started</TabsTrigger>
          <TabsTrigger value="sites-assets" className="text-xs md:text-sm">Sites & Assets</TabsTrigger>
          <TabsTrigger value="sop-generation" className="text-xs md:text-sm">SOP Generation</TabsTrigger>
          <TabsTrigger value="documents" className="text-xs md:text-sm">Documents</TabsTrigger>
          <TabsTrigger value="reviews" className="text-xs md:text-sm">Reviews</TabsTrigger>
          <TabsTrigger value="ai-agents" className="text-xs md:text-sm">AI Agents</TabsTrigger>
        </TabsList>

        {/* Getting Started Tab */}
        <TabsContent value="getting-started" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-yellow-500" />
                Quick Start Guide
              </CardTitle>
              <CardDescription>
                Get up and running in 5 minutes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4">
                {[
                  {
                    step: 1,
                    title: "Upload Reference Documents",
                    description: "Upload OEM manuals, regulations, and internal standards to the Documents page. The AI uses these to generate detailed, accurate SOPs.",
                    link: "/documents",
                    linkText: "Go to Documents",
                  },
                  {
                    step: 2,
                    title: "Review Your Sites & Assets",
                    description: "Check that your sites and equipment are properly configured with correct manufacturers, models, and hazard classifications.",
                    link: "/assets",
                    linkText: "View Assets",
                  },
                  {
                    step: 3,
                    title: "Generate Your First SOP",
                    description: "Select a site, equipment, and task template. Our 5-agent AI pipeline will create a comprehensive procedure tailored to your context.",
                    link: "/sops/generate",
                    linkText: "Generate SOP",
                  },
                  {
                    step: 4,
                    title: "Review & Approve",
                    description: "High-risk SOPs go through Safety → SME → EHS review. Lower risk SOPs have expedited workflows.",
                    link: "/reviews",
                    linkText: "View Reviews",
                  },
                ].map((item) => (
                  <div key={item.step} className="flex gap-4 p-4 rounded-lg border bg-card">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold shrink-0">
                      {item.step}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{item.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                      <Button variant="outline" size="sm" asChild>
                        <Link href={item.link}>
                          {item.linkText}
                          <ArrowRight className="ml-2 h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  Reduce Documentation Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Generate comprehensive SOPs in minutes instead of hours. AI extracts relevant procedures from your existing documentation.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Shield className="h-4 w-4 text-blue-500" />
                  Ensure Compliance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Automatic regulatory mapping ensures your procedures meet EPA, OSHA, and state requirements with proper citations.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Target className="h-4 w-4 text-purple-500" />
                  Site-Specific Context
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  SOPs adapt to climate zones, throughput tiers, and local regulations. No more one-size-fits-all procedures.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Sites & Assets Tab */}
        <TabsContent value="sites-assets" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-blue-500" />
                  Sites
                </CardTitle>
                <CardDescription>
                  Physical locations where equipment is installed
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Each site represents a fuel station or facility with its own characteristics that affect SOP generation:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <Globe className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <span><strong>Climate Zone:</strong> Tropical, arid, temperate, continental, or polar — affects maintenance schedules and procedures</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <TrendingUp className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <span><strong>Throughput Tier:</strong> High, medium, or low volume — determines inspection frequency</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <FileText className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <span><strong>Jurisdictions:</strong> Federal and state codes that apply to the location</span>
                  </li>
                </ul>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/sites">
                    Manage Sites
                    <ArrowRight className="ml-2 h-3 w-3" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Boxes className="h-5 w-5 text-orange-500" />
                  Assets
                </CardTitle>
                <CardDescription>
                  Equipment that requires SOPs
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Assets are individual pieces of equipment. The more detail you provide, the better your SOPs:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <Boxes className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <span><strong>Equipment Class:</strong> Fuel dispenser, ATG system, tank, pump, generator, etc.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <FileCheck className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <span><strong>Manufacturer & Model:</strong> Used to find matching OEM documentation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <span><strong>Hazard Classes:</strong> Flammable, electrical, confined space, etc. — triggers safety requirements</span>
                  </li>
                </ul>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/assets">
                    Manage Assets
                    <ArrowRight className="ml-2 h-3 w-3" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Equipment Classes</CardTitle>
              <CardDescription>
                The system supports 12 equipment classes, each with specialized task templates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  "Fuel Dispenser",
                  "ATG System",
                  "Electrical Panel",
                  "Tank",
                  "Pump",
                  "Generator",
                  "Vapor Recovery",
                  "POS System",
                  "Tank Monitor",
                  "Lighting",
                  "HVAC",
                  "Fire Suppression",
                ].map((cls) => (
                  <Badge key={cls} variant="outline" className="justify-center py-2">
                    {cls}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* SOP Generation Tab */}
        <TabsContent value="sop-generation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-yellow-500" />
                The 4-Step Generation Process
              </CardTitle>
              <CardDescription>
                Creating an SOP is simple — the AI handles the complexity
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4">
                {[
                  { step: 1, title: "Select Site", desc: "Choose the location where the procedure will be performed" },
                  { step: 2, title: "Select Equipment", desc: "Pick the specific asset that needs the SOP" },
                  { step: 3, title: "Select Task", desc: "Choose from pre-built task templates for the equipment class" },
                  { step: 4, title: "Generate", desc: "AI creates a comprehensive, context-aware procedure" },
                ].map((item) => (
                  <div key={item.step} className="text-center p-4 rounded-lg border bg-muted/30">
                    <div className="mx-auto mb-2 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                      {item.step}
                    </div>
                    <h4 className="font-medium mb-1">{item.title}</h4>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-500" />
                5-Agent AI Pipeline
              </CardTitle>
              <CardDescription>
                Each SOP is processed by 5 specialized AI agents working in sequence
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  {
                    name: "OEM Extraction Agent",
                    desc: "Searches uploaded OEM manuals to extract manufacturer-specific procedures, part numbers, torque specifications, and calibration steps.",
                    color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
                  },
                  {
                    name: "Regulatory Mapping Agent",
                    desc: "Maps procedures to applicable EPA, OSHA, NFPA, and state regulations. Ensures compliance requirements are embedded in steps.",
                    color: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
                  },
                  {
                    name: "Contextualization Agent",
                    desc: "Adapts procedures to site-specific conditions: climate zone, throughput tier, operational hours, and local requirements.",
                    color: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
                  },
                  {
                    name: "Draft Generation Agent",
                    desc: "Combines all inputs into a structured SOP with numbered steps, warnings, PPE requirements, and safety checkpoints.",
                    color: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
                  },
                  {
                    name: "QA Validation Agent",
                    desc: "Reviews the draft for completeness, safety gaps, regulatory compliance, and logical flow. Suggests improvements.",
                    color: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
                  },
                ].map((agent, index) => (
                  <div key={agent.name} className="flex gap-4 items-start">
                    <div className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 ${agent.color}`}>
                      Agent {index + 1}
                    </div>
                    <div>
                      <h4 className="font-medium">{agent.name}</h4>
                      <p className="text-sm text-muted-foreground">{agent.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Risk-Based Workflows</CardTitle>
              <CardDescription>
                SOPs are automatically assigned risk tiers that determine the review workflow
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="p-4 rounded-lg border-l-4 border-l-red-500 bg-red-50 dark:bg-red-950/30">
                  <h4 className="font-semibold text-red-700 dark:text-red-300 mb-1">HIGH Risk</h4>
                  <p className="text-sm text-muted-foreground mb-2">Confined space, high voltage, hazardous materials</p>
                  <p className="text-xs">Safety → SME → EHS Review</p>
                </div>
                <div className="p-4 rounded-lg border-l-4 border-l-yellow-500 bg-yellow-50 dark:bg-yellow-950/30">
                  <h4 className="font-semibold text-yellow-700 dark:text-yellow-300 mb-1">MEDIUM Risk</h4>
                  <p className="text-sm text-muted-foreground mb-2">Standard maintenance with some hazards</p>
                  <p className="text-xs">SME → EHS Review</p>
                </div>
                <div className="p-4 rounded-lg border-l-4 border-l-green-500 bg-green-50 dark:bg-green-950/30">
                  <h4 className="font-semibold text-green-700 dark:text-green-300 mb-1">LOW Risk</h4>
                  <p className="text-sm text-muted-foreground mb-2">Basic inspections, visual checks</p>
                  <p className="text-xs">SME Review Only</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-6">
          <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-blue-500" />
                Why Upload Documents?
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                The quality of generated SOPs directly depends on the reference materials available.
                Without uploaded documents, the AI generates generic industry-standard procedures.
                With relevant documents, SOPs include <strong>specific OEM procedures</strong>,
                <strong>exact regulatory citations</strong>, and <strong>company-specific requirements</strong>.
              </p>
              <Button asChild>
                <Link href="/documents">
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Documents
                </Link>
              </Button>
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-blue-500" />
                  OEM Manuals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Upload manufacturer service manuals for equipment-specific procedures.
                </p>
                <div className="text-sm">
                  <p className="font-medium mb-1">What you get:</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Exact part numbers</li>
                    <li>Torque specifications</li>
                    <li>Calibration procedures</li>
                    <li>Manufacturer warnings</li>
                  </ul>
                </div>
                <div className="text-sm">
                  <p className="font-medium mb-1">Examples:</p>
                  <p className="text-muted-foreground">
                    Gilbarco Encore, Veeder-Root TLS, Red Jacket pumps, Caterpillar generators
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-4 w-4 text-green-500" />
                  Regulations
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Upload regulatory documents for automatic compliance mapping.
                </p>
                <div className="text-sm">
                  <p className="font-medium mb-1">What you get:</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Compliance citations</li>
                    <li>Required intervals</li>
                    <li>Documentation requirements</li>
                    <li>Permit references</li>
                  </ul>
                </div>
                <div className="text-sm">
                  <p className="font-medium mb-1">Examples:</p>
                  <p className="text-muted-foreground">
                    40 CFR 280 (EPA UST), NFPA 30, OSHA 1910, state UST codes
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Shield className="h-4 w-4 text-purple-500" />
                  Internal Standards
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Upload your company&apos;s safety protocols and procedures.
                </p>
                <div className="text-sm">
                  <p className="font-medium mb-1">What you get:</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Company PPE standards</li>
                    <li>Approval workflows</li>
                    <li>Escalation procedures</li>
                    <li>Training requirements</li>
                  </ul>
                </div>
                <div className="text-sm">
                  <p className="font-medium mb-1">Examples:</p>
                  <p className="text-muted-foreground">
                    Safety manual, PPE matrix, LOTO procedures, emergency contacts
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                How RAG Works
              </CardTitle>
              <CardDescription>
                Retrieval-Augmented Generation ensures accurate, grounded responses
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4">
                {[
                  { step: "Upload", desc: "PDFs are uploaded and processed" },
                  { step: "Chunk", desc: "Documents split into semantic sections" },
                  { step: "Embed", desc: "Text converted to vector embeddings" },
                  { step: "Retrieve", desc: "Relevant sections found during generation" },
                ].map((item, i) => (
                  <div key={item.step} className="flex items-center gap-2">
                    <div className="text-center flex-1">
                      <div className="h-10 w-10 mx-auto rounded-full bg-muted flex items-center justify-center text-sm font-medium mb-2">
                        {i + 1}
                      </div>
                      <h4 className="font-medium text-sm">{item.step}</h4>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                    {i < 3 && <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reviews Tab */}
        <TabsContent value="reviews" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-green-500" />
                Review Workflow
              </CardTitle>
              <CardDescription>
                Multi-stage approval ensures safety and quality
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row gap-4 items-center justify-center py-4">
                {[
                  { stage: "Safety Review", role: "Safety Specialist", color: "bg-yellow-100 dark:bg-yellow-900/30" },
                  { stage: "SME Review", role: "Subject Matter Expert", color: "bg-blue-100 dark:bg-blue-900/30" },
                  { stage: "EHS Review", role: "EHS Manager", color: "bg-green-100 dark:bg-green-900/30" },
                ].map((item, i) => (
                  <div key={item.stage} className="flex items-center gap-4">
                    <div className={`p-4 rounded-lg text-center ${item.color}`}>
                      <h4 className="font-medium">{item.stage}</h4>
                      <p className="text-xs text-muted-foreground">{item.role}</p>
                    </div>
                    {i < 2 && <ArrowRight className="h-5 w-5 text-muted-foreground hidden md:block" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Review Decisions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { decision: "Approved", desc: "SOP meets all requirements, proceeds to next stage", color: "text-green-600" },
                  { decision: "Approved with Edits", desc: "Minor changes made, proceeds to next stage", color: "text-blue-600" },
                  { decision: "Revisions Requested", desc: "Returns to author for modifications", color: "text-yellow-600" },
                  { decision: "Rejected", desc: "Significant issues, requires major rework", color: "text-red-600" },
                ].map((item) => (
                  <div key={item.decision} className="flex items-start gap-2">
                    <CheckCircle className={`h-4 w-4 mt-0.5 ${item.color}`} />
                    <div>
                      <span className="font-medium">{item.decision}:</span>{" "}
                      <span className="text-sm text-muted-foreground">{item.desc}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Stage-Specific Checklists</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <h4 className="font-medium text-yellow-600 mb-1">Safety Review</h4>
                  <p className="text-sm text-muted-foreground">
                    PPE requirements, hazard identification, warning adequacy, emergency procedures
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-blue-600 mb-1">SME Review</h4>
                  <p className="text-sm text-muted-foreground">
                    Technical accuracy, step completeness, tool requirements, procedure logic
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-green-600 mb-1">EHS Review</h4>
                  <p className="text-sm text-muted-foreground">
                    Regulatory compliance, documentation standards, training requirements
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>SLA Tracking</CardTitle>
              <CardDescription>Reviews have time-based SLAs to ensure timely completion</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Clock className="h-5 w-5 text-yellow-500" />
                  <div>
                    <p className="font-medium">Safety Review</p>
                    <p className="text-sm text-muted-foreground">48 hour SLA</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Clock className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="font-medium">SME Review</p>
                    <p className="text-sm text-muted-foreground">48 hour SLA</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Clock className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium">EHS Review</p>
                    <p className="text-sm text-muted-foreground">24 hour SLA</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI Agents Tab */}
        <TabsContent value="ai-agents" className="space-y-6">
          <Card className="border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-500" />
                AI-First Architecture
              </CardTitle>
              <CardDescription>
                Purpose-built AI agents for industrial documentation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                SOP Command Center uses a multi-agent architecture where specialized AI agents work together to create,
                validate, and improve Standard Operating Procedures. Each agent is optimized for its specific task,
                ensuring high-quality output at every stage.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-green-500" />
                Current Agents
              </CardTitle>
              <CardDescription>
                5 specialized agents powering SOP generation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    name: "OEM Extraction",
                    icon: BookOpen,
                    desc: "Extracts procedures from manufacturer documentation",
                    capabilities: ["Part number extraction", "Torque specs", "Calibration procedures", "OEM warnings"],
                  },
                  {
                    name: "Regulatory Mapping",
                    icon: FileText,
                    desc: "Maps procedures to applicable regulations",
                    capabilities: ["EPA compliance", "OSHA requirements", "State codes", "NFPA standards"],
                  },
                  {
                    name: "Contextualization",
                    icon: Globe,
                    desc: "Adapts procedures to site context",
                    capabilities: ["Climate adaptation", "Throughput scaling", "Local requirements", "Operational hours"],
                  },
                  {
                    name: "Draft Generation",
                    icon: Sparkles,
                    desc: "Creates structured SOP documents",
                    capabilities: ["Step sequencing", "Warning placement", "PPE requirements", "Safety checkpoints"],
                  },
                  {
                    name: "QA Validation",
                    icon: CheckCircle,
                    desc: "Reviews for quality and completeness",
                    capabilities: ["Safety gap analysis", "Compliance check", "Logic validation", "Completeness score"],
                  },
                  {
                    name: "Chat Assistant",
                    icon: Bot,
                    desc: "Context-aware help throughout the platform",
                    capabilities: ["SOP questions", "Generation guidance", "Platform help", "Document search"],
                  },
                ].map((agent) => (
                  <Card key={agent.name} className="border-muted">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <agent.icon className="h-4 w-4 text-primary" />
                        {agent.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-muted-foreground mb-2">{agent.desc}</p>
                      <div className="flex flex-wrap gap-1">
                        {agent.capabilities.map((cap) => (
                          <Badge key={cap} variant="secondary" className="text-xs">
                            {cap}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-5 w-5 text-blue-500" />
                Future Roadmap
              </CardTitle>
              <CardDescription>
                Planned AI capabilities for upcoming releases
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  {
                    name: "Translation Agent",
                    status: "Planned",
                    desc: "Automatic translation of SOPs to Spanish, French, and other languages while maintaining technical accuracy.",
                  },
                  {
                    name: "Version Diff Agent",
                    status: "Planned",
                    desc: "Intelligently compare SOP versions, highlighting safety-critical changes and suggesting review focus areas.",
                  },
                  {
                    name: "Training Generator",
                    status: "Research",
                    desc: "Generate training materials, quizzes, and competency assessments from approved SOPs.",
                  },
                  {
                    name: "Incident Analyzer",
                    status: "Research",
                    desc: "Analyze incident reports to suggest SOP improvements and identify procedure gaps.",
                  },
                  {
                    name: "Predictive Maintenance",
                    status: "Research",
                    desc: "Recommend SOP updates based on equipment telemetry and failure patterns.",
                  },
                  {
                    name: "Voice Procedure",
                    status: "Concept",
                    desc: "Voice-guided SOP execution with hands-free checkoff and photo documentation.",
                  },
                ].map((item) => (
                  <div key={item.name} className="flex gap-3 p-3 rounded-lg border">
                    <div className="shrink-0">
                      <Badge variant={item.status === "Planned" ? "default" : "secondary"}>
                        {item.status}
                      </Badge>
                    </div>
                    <div>
                      <h4 className="font-medium">{item.name}</h4>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-orange-500" />
                Human-in-the-Loop Design
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                While AI accelerates SOP creation, human expertise remains central to the process.
                Our design ensures AI suggestions are always reviewed by qualified personnel before becoming official procedures.
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="p-4 rounded-lg bg-muted/50">
                  <h4 className="font-medium mb-1">AI Drafts</h4>
                  <p className="text-sm text-muted-foreground">
                    AI generates initial drafts, but never publishes without approval
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <h4 className="font-medium mb-1">Human Validates</h4>
                  <p className="text-sm text-muted-foreground">
                    SMEs and safety specialists review all AI-generated content
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <h4 className="font-medium mb-1">Continuous Learning</h4>
                  <p className="text-sm text-muted-foreground">
                    Review feedback improves future AI suggestions
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
