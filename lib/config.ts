// App configuration for BP SOP Command Center

export const appConfig = {
  name: "BP SOP Command Center",
  description:
    "Generate Standard Operating Procedures for inventory parts replacement",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
}

// Navigation configuration
export const navigationItems = [
  {
    label: "Dashboard",
    href: "/",
    icon: "LayoutDashboard",
  },
  {
    label: "SOPs",
    href: "/sops",
    icon: "FileText",
  },
  {
    label: "Reviews",
    href: "/reviews",
    icon: "ClipboardCheck",
  },
  {
    label: "Documents",
    href: "/documents",
    icon: "Upload",
  },
  {
    label: "Asset Catalog",
    href: "/asset-catalog",
    icon: "Boxes",
  },
  {
    label: "Ingest Report",
    href: "/ingest",
    icon: "FileInput",
  },
] as const

export type NavigationItem = (typeof navigationItems)[number]
