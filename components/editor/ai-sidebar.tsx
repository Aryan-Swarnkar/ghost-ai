"use client"

import { Bot, Sparkles, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface AiSidebarProps {
  isOpen: boolean
  onClose: () => void
}

export function AiSidebar({ isOpen, onClose }: AiSidebarProps) {
  return (
    <aside
      id="ai-sidebar"
      aria-label="AI assistant"
      aria-hidden={!isOpen}
      inert={!isOpen}
      className={cn(
        "fixed top-14 right-0 bottom-0 z-40 flex w-80 max-w-[calc(100vw-3rem)] flex-col border-l border-line bg-surface shadow-xl transition-transform duration-300 ease-in-out motion-reduce:transition-none",
        isOpen ? "translate-x-0" : "translate-x-full"
      )}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-ai-text" aria-hidden />
          <h2 className="text-sm font-semibold text-copy">AI Assistant</h2>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close AI sidebar"
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="flex size-10 items-center justify-center rounded-xl bg-ai/10 text-ai-text">
          <Bot className="size-5" aria-hidden />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-copy-secondary">
            AI chat coming soon
          </p>
          <p className="text-xs leading-relaxed text-copy-muted">
            Ask Ghost AI to generate or extend your architecture from this
            panel.
          </p>
        </div>
      </div>
    </aside>
  )
}
