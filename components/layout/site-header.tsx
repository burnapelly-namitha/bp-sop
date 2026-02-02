"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { Moon, Sun, LayoutDashboard, Building2, Boxes, FileText, MessageSquare, Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/layout/logo"
import { cn } from "@/lib/utils"

interface SiteHeaderProps {
  onChatToggle?: () => void
}

export function SiteHeader({ onChatToggle }: SiteHeaderProps) {
  const { theme, setTheme } = useTheme()
  const pathname = usePathname()

  return (
    <header className="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50 w-full border-b backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        {/* Left side: Logo and navigation */}
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <Logo height={20} />
            <Link
              href="/"
              className="hidden text-sm font-semibold sm:inline-block"
            >
              BP SOP Command Center
            </Link>
          </div>

          <nav className="flex items-center gap-6">
            <Link
              href="/"
              className={cn(
                "flex items-center gap-2 text-sm transition-colors",
                pathname === "/"
                  ? "font-medium text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <Link
              href="/sites"
              className={cn(
                "flex items-center gap-2 text-sm transition-colors",
                pathname === "/sites" || pathname.startsWith("/sites/")
                  ? "font-medium text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline">Sites</span>
            </Link>
            <Link
              href="/sops"
              className={cn(
                "flex items-center gap-2 text-sm transition-colors",
                pathname === "/sops" || pathname.startsWith("/sops/")
                  ? "font-medium text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">SOPs</span>
            </Link>
          </nav>
        </div>

        {/* Right side: Actions */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={onChatToggle}
            aria-label="Toggle chat"
          >
            <MessageSquare className="h-4 w-4" />
            <span className="sr-only">Toggle chat</span>
          </Button>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
