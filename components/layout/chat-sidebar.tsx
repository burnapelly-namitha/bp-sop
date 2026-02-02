"use client";

import { useState, useRef, useEffect } from "react";
import { useSimpleChat } from "@/hooks/use-simple-chat";
import { X, Sparkles, Send, Loader2, RefreshCw, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

interface ChatSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  context?: "general" | "sop" | "generation";
  sopContext?: {
    sop: {
      sopNumber: string;
      version: number;
      status: string;
      riskTier: string;
      content: {
        title: string;
        purpose: string;
        scope: string;
        ppe: Array<{ item: string; required: boolean; specification?: string }>;
        warnings: Array<{ type: string; message: string }>;
        steps: Array<{
          number: number;
          instruction: string;
          isSafetyCheckpoint: boolean;
          warnings?: string[];
          checkpoints?: string[];
        }>;
        emergencyProcedures: Array<{ condition: string; action: string }>;
      };
    };
    site?: { name: string; location: { city: string; state: string } };
    asset?: { name: string; equipmentClass: string; manufacturer: string; model: string };
    task?: { name: string; category: string; description: string };
  } | null;
}

const SUGGESTED_QUESTIONS = {
  general: [
    "How do I generate an SOP?",
    "What equipment types are supported?",
    "How does the review workflow work?",
  ],
  sop: [
    "Explain step 1 in more detail",
    "Why is PPE required for this procedure?",
    "What should I do in an emergency?",
  ],
  generation: [
    "Which assets need SOPs most urgently?",
    "What documents should I upload first?",
    "Explain the 5-agent generation process",
  ],
};

export function ChatSidebar({ isOpen, onClose, context = "general", sopContext }: ChatSidebarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState("");

  const { messages, sendMessage, isLoading, clearMessages } = useSimpleChat({
    api: "/api/chat",
    body: {
      context,
      sopContext,
    },
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input when sidebar opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  // Reset messages when context changes
  useEffect(() => {
    clearMessages();
  }, [context, sopContext?.sop?.sopNumber, clearMessages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const message = inputValue.trim();
    setInputValue("");
    await sendMessage(message);
  };

  const handleSuggestedQuestion = async (question: string) => {
    if (isLoading) return;
    await sendMessage(question);
  };

  const contextTitle = {
    general: "SOP Assistant",
    sop: sopContext?.sop?.sopNumber || "SOP Assistant",
    generation: "Generation Helper",
  };

  const contextDescription = {
    general: "Ask about SOPs, equipment, or procedures",
    sop: `Asking about ${sopContext?.sop?.content?.title || "this SOP"}`,
    generation: "Help selecting assets and tasks",
  };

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
          "fixed right-0 top-0 z-50 h-screen w-96 border-l bg-card shadow-lg transition-transform duration-300 ease-in-out flex flex-col",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b p-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {context === "sop" ? (
              <FileText className="h-5 w-5 text-primary shrink-0" />
            ) : (
              <Sparkles className="h-5 w-5 text-primary shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="text-lg font-semibold truncate">{contextTitle[context]}</h2>
              <p className="text-xs text-muted-foreground truncate">
                {contextDescription[context]}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={clearMessages}
                className="h-8 w-8"
                title="Clear chat"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X className="h-4 w-4" />
              <span className="sr-only">Close chat</span>
            </Button>
          </div>
        </div>

        {/* Chat Content */}
        <ScrollArea className="flex-1" ref={scrollRef}>
          <div className="p-4 space-y-4">
            {/* Welcome message */}
            {messages.length === 0 && (
              <>
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-sm">
                    {context === "sop"
                      ? `I can help you understand this SOP. Ask me about specific steps, safety requirements, or procedures.`
                      : context === "generation"
                        ? `I'll help you generate a new SOP. Ask me which assets need attention or how to choose the right task template.`
                        : `I'm your SOP assistant. I can help you:`}
                  </p>
                  {context === "general" && (
                    <ul className="mt-2 text-sm space-y-1 text-muted-foreground">
                      <li>• Generate SOPs for equipment</li>
                      <li>• Answer questions about procedures</li>
                      <li>• Explain safety requirements</li>
                      <li>• Guide you through reviews</li>
                    </ul>
                  )}
                </div>

                {/* Suggested questions */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Try asking:</p>
                  {SUGGESTED_QUESTIONS[context].map((question, index) => (
                    <button
                      key={index}
                      onClick={() => handleSuggestedQuestion(question)}
                      disabled={isLoading}
                      className="block w-full text-left text-sm p-2 rounded-md border hover:bg-muted transition-colors disabled:opacity-50"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Messages */}
            {messages.map((message, index) => {
              const isLastMessage = index === messages.length - 1;
              const isEmptyAssistant = message.role === "assistant" && !message.content;
              const showSpinner = isLoading && isLastMessage && isEmptyAssistant;

              // Don't render empty assistant messages - we'll show spinner separately
              if (isEmptyAssistant) return null;

              return (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-3",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-lg p-3 text-sm",
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    )}
                  >
                    {message.role === "user" ? (
                      <p>{message.content}</p>
                    ) : (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <ReactMarkdown
                          components={{
                            p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                            ul: ({ children }) => (
                              <ul className="list-disc pl-4 mb-2">{children}</ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="list-decimal pl-4 mb-2">{children}</ol>
                            ),
                            li: ({ children }) => <li className="mb-1">{children}</li>,
                            strong: ({ children }) => (
                              <strong className="font-semibold">{children}</strong>
                            ),
                            code: ({ children }) => (
                              <code className="bg-background/50 px-1 rounded text-xs">
                                {children}
                              </code>
                            ),
                          }}
                        >
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Loading indicator */}
            {isLoading && (
              <div className="flex gap-3">
                <div className="bg-muted rounded-lg p-3">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t p-4 shrink-0">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                context === "sop"
                  ? "Ask about this SOP..."
                  : "Ask about SOPs, assets, or procedures..."
              }
              className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isLoading}
            />
            <Button type="submit" size="icon" disabled={isLoading || !inputValue.trim()}>
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
          <p className="mt-2 text-xs text-muted-foreground">
            Powered by Gemini • Responses may not always be accurate
          </p>
        </div>
      </aside>
    </>
  );
}
