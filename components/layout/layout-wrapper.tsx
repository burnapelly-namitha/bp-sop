"use client"

import { ReactNode } from "react"
import { SiteHeader } from "./site-header"
import { ChatSidebar } from "./chat-sidebar"
import { ChatProvider, useChatContext } from "./chat-context"
import { cn } from "@/lib/utils"

interface LayoutWrapperProps {
  children: ReactNode
}

function LayoutContent({ children }: { children: ReactNode }) {
  const { isOpen, setIsOpen, context, sopContext } = useChatContext()

  return (
    <div className="relative flex min-h-screen flex-col">
      <SiteHeader onChatToggle={() => setIsOpen(!isOpen)} />
      <ChatSidebar
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        context={context}
        sopContext={sopContext}
      />
      <main
        className={cn(
          "flex-1 transition-all duration-300 ease-in-out",
          isOpen ? "md:mr-96" : "mr-0"
        )}
      >
        {children}
      </main>
    </div>
  )
}

export function LayoutWrapper({ children }: LayoutWrapperProps) {
  return (
    <ChatProvider>
      <LayoutContent>{children}</LayoutContent>
    </ChatProvider>
  )
}
