"use client"

import { useRef } from "react"
import { Download, FileText, Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"

export function AiSpecsTab() {
  const cardRef = useRef<HTMLElement>(null)

  function revealDemoSpec() {
    cardRef.current?.focus()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
      <Button
        type="button"
        onClick={revealDemoSpec}
        className="w-full bg-brand text-white hover:bg-brand/90"
      >
        <Sparkles aria-hidden />
        Generated Spec
      </Button>

      <article
        ref={cardRef}
        tabIndex={-1}
        aria-label="Demo generated spec"
        className="rounded-2xl border border-line bg-elevated p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <FileText
              className="size-4 shrink-0 text-ai-text"
              aria-hidden
            />
            <h3 className="truncate text-sm font-semibold text-copy">
              Architecture Spec
            </h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled
            aria-label="Download spec"
            className="shrink-0 text-copy-muted"
          >
            <Download aria-hidden />
          </Button>
        </div>
        <p className="mt-2 font-mono text-[0.6875rem] text-copy-faint">
          architecture.spec.md
        </p>
        <p className="mt-2 text-xs leading-relaxed text-copy-secondary">
          Service boundaries, data model, API contracts, and deployment
          topology for the proposed architecture.
        </p>
      </article>
    </div>
  )
}
