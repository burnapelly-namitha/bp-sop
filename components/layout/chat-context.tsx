"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface SOPContextData {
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
}

interface ChatContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  context: "general" | "sop" | "generation";
  setContext: (context: "general" | "sop" | "generation") => void;
  sopContext: SOPContextData | null;
  setSopContext: (context: SOPContextData | null) => void;
}

const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [context, setContext] = useState<"general" | "sop" | "generation">("general");
  const [sopContext, setSopContext] = useState<SOPContextData | null>(null);

  return (
    <ChatContext.Provider
      value={{
        isOpen,
        setIsOpen,
        context,
        setContext,
        sopContext,
        setSopContext,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChatContext must be used within a ChatProvider");
  }
  return context;
}
