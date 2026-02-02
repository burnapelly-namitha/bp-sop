"use client"

import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"
import {
  Sidebar,
  SidebarContent as ShadcnSidebarContent,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { SidebarContent } from "./sidebar-content"
import { Logo } from "./logo"

export function AppSidebar() {
  const { theme, setTheme } = useTheme()

  return (
    <Sidebar
      variant="inset"
      className="border-r-0 border-purple-700 [&>div]:border-r-0"
    >
      <SidebarHeader className="h-auto flex-col border-b-0 py-4 text-center">
        <Logo height={28} />
        <span className="text-xs font-semibold text-foreground">
          CONTRACTOR ANALYSIS
        </span>
      </SidebarHeader>
      <ShadcnSidebarContent>
        <SidebarContent />
      </ShadcnSidebarContent>
      <SidebarFooter className="border-t-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label="Toggle theme"
          className="w-full"
        >
          <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  )
}
