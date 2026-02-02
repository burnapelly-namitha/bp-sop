"use client"

import { X, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

interface ChatSidebarProps {
  isOpen: boolean
  onClose: () => void
}

export function ChatSidebar({ isOpen, onClose }: ChatSidebarProps) {
  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}

      {/* Chat Sidebar */}
      <aside
        className={cn(
          "fixed right-0 top-16 z-40 h-[calc(100vh-4rem)] w-80 border-l bg-background transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b p-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">SOP Assistant</h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close chat</span>
            </Button>
          </div>

          {/* Chat Content */}
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              <div className="rounded-lg bg-muted p-3">
                <p className="text-sm">
                  👋 Hello! I&apos;m your SOP assistant. I can help you:
                </p>
                <ul className="mt-2 text-sm space-y-1 text-muted-foreground">
                  <li>• Find relevant SOPs for an asset</li>
                  <li>• Answer questions about maintenance procedures</li>
                  <li>• Locate OEM documentation</li>
                  <li>• Explain safety protocols</li>
                </ul>
              </div>
              
              {/* Placeholder for chat messages */}
              <div className="text-center text-sm text-muted-foreground py-8">
                Ask me anything about your assets or procedures
              </div>
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="border-t p-4">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ask about SOPs, assets, or procedures..."
                className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                disabled
              />
              <Button size="sm" disabled>
                Send
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              AI-powered chat coming soon
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
