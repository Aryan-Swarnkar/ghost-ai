"use client"

import { useReactFlow } from "@xyflow/react"
import { Maximize, Redo2, Undo2, ZoomIn, ZoomOut } from "lucide-react"

import { Button } from "@/components/ui/button"

const ZOOM_ANIMATION_MS = 200

export interface CanvasControlsProps {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}

export function CanvasControls({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: CanvasControlsProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow()

  return (
    <div
      role="toolbar"
      aria-label="Canvas controls"
      className="absolute bottom-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-surface/95 p-1.5 shadow-lg backdrop-blur md:bottom-6 md:left-6 md:translate-x-0"
    >
      <div
        role="group"
        aria-label="Zoom controls"
        className="flex items-center gap-1"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Zoom out"
          title="Zoom out"
          className="rounded-full text-copy-secondary hover:text-copy"
          onClick={() => zoomOut({ duration: ZOOM_ANIMATION_MS })}
        >
          <ZoomOut className="size-5" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Fit view"
          title="Fit view"
          className="rounded-full text-copy-secondary hover:text-copy"
          onClick={() => fitView({ duration: ZOOM_ANIMATION_MS })}
        >
          <Maximize className="size-5" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Zoom in"
          title="Zoom in"
          className="rounded-full text-copy-secondary hover:text-copy"
          onClick={() => zoomIn({ duration: ZOOM_ANIMATION_MS })}
        >
          <ZoomIn className="size-5" aria-hidden />
        </Button>
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        className="mx-0.5 h-5 w-px bg-line"
      />
      <div
        role="group"
        aria-label="History controls"
        className="flex items-center gap-1"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Undo"
          title="Undo"
          disabled={!canUndo}
          className="rounded-full text-copy-secondary hover:text-copy"
          onClick={onUndo}
        >
          <Undo2 className="size-5" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Redo"
          title="Redo"
          disabled={!canRedo}
          className="rounded-full text-copy-secondary hover:text-copy"
          onClick={onRedo}
        >
          <Redo2 className="size-5" aria-hidden />
        </Button>
      </div>
    </div>
  )
}
