"use client"

import { CloudOff, Loader2, RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"

export function CanvasLoadingOverlay({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-page/95 backdrop-blur-sm"
    >
      <Loader2 className="size-5 animate-spin text-brand" aria-hidden />
      <p className="text-sm text-copy-secondary">{label}</p>
    </div>
  )
}

export function CanvasLoadErrorOverlay({
  message,
  onRetry,
}: {
  message: string | null
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-page px-6 text-center"
    >
      <div className="flex size-12 items-center justify-center rounded-xl border border-line bg-surface text-error">
        <CloudOff className="size-5" aria-hidden />
      </div>
      <p className="mt-4 text-sm font-medium text-copy">
        Couldn&apos;t load saved canvas
      </p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-copy-muted">
        {message ?? "We couldn't load the saved canvas. Try again."}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={onRetry}
      >
        <RotateCw />
        Try again
      </Button>
    </div>
  )
}
