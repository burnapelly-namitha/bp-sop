"use client"

import { ReactNode, useState } from "react"
import { SiteHeader } from "./site-header"
import { ChatSidebar } from "./chat-sidebar"
import { cn } from "@/lib/utils"

interface LayoutWrapperProps {
  children: ReactNode
}

export function LayoutWrapper({ children }: LayoutWrapperProps) {
  const [isChatOpen, setIsChatOpen] = useState(false)

  return (
    <div className="relative flex min-h-screen flex-col">
      <SiteHeader onChatToggle={() => setIsChatOpen(!isChatOpen)} />
      <ChatSidebar isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
      <main
        className={cn(
          "flex-1 transition-all duration-300 ease-in-out",
          isChatOpen ? "md:mr-80" : "mr-0"
        )}
      >
        {children}
      </main>
    </div>
  )
}
