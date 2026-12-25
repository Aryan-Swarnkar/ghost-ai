"use client"

import { Bot, X } from "lucide-react"

import { AiArchitectTab } from "@/components/editor/ai-architect-tab"
import { AiSpecsTab } from "@/components/editor/ai-specs-tab"
import { Button } from "@/components/ui/button"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export interface AiSidebarProps {
  isOpen: boolean
  onClose: () => void
}

const TAB_TRIGGER_CLASS =
  "flex-1 text-copy-muted hover:text-copy data-active:bg-brand-dim data-active:text-brand dark:data-active:border-transparent dark:data-active:bg-brand-dim dark:data-active:text-brand"

export function AiSidebar({ isOpen, onClose }: AiSidebarProps) {
  return (
    <aside
      id="ai-sidebar"
      aria-label="AI assistant"
      aria-hidden={!isOpen}
      inert={!isOpen}
      className={cn(
        "fixed top-14 right-0 bottom-0 z-40 flex w-80 max-w-[calc(100vw-3rem)] flex-col border-l border-line bg-page/95 shadow-xl transition-transform duration-300 ease-in-out motion-reduce:transition-none",
        isOpen ? "translate-x-0" : "translate-x-full"
      )}
    >
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-ai/10 text-ai-text">
            <Bot className="size-4" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-ai-text">Ghost AI</p>
            <h2 className="text-sm font-semibold text-copy">AI Workspace</h2>
            <p className="text-xs text-copy-muted">
              Collaborate with Ghost AI
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close AI sidebar"
          onClick={onClose}
          className="shrink-0"
        >
          <X className="size-4" />
        </Button>
      </header>

      <Tabs defaultValue="architect" className="min-h-0 flex-1 gap-0">
        <div className="shrink-0 border-b border-line px-4 py-2">
          <TabsList className="w-full bg-subtle">
            <TabsTrigger value="architect" className={TAB_TRIGGER_CLASS}>
              AI Architect
            </TabsTrigger>
            <TabsTrigger value="specs" className={TAB_TRIGGER_CLASS}>
              Specs
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent
          value="architect"
          keepMounted
          className="flex min-h-0 flex-1 flex-col"
        >
          <AiArchitectTab />
        </TabsContent>
        <TabsContent
          value="specs"
          keepMounted
          className="flex min-h-0 flex-1 flex-col"
        >
          <AiSpecsTab />
        </TabsContent>
      </Tabs>
    </aside>
  )
}
