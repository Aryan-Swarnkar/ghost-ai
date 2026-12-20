"use client"

import {
  Circle,
  Cylinder,
  Diamond,
  Hexagon,
  Pill,
  RectangleHorizontal,
  type LucideIcon,
} from "lucide-react"
import { useRef, type DragEvent } from "react"

import { Button } from "@/components/ui/button"
import { DEFAULT_NODE_COLOR } from "@/lib/canvas-colors"
import {
  CANVAS_SHAPES,
  getShapeDragPayload,
  SHAPE_DEFINITIONS,
  SHAPE_DRAG_MIME,
} from "@/lib/canvas-shapes"
import type { CanvasShape } from "@/types/canvas"

import { ShapeVisual } from "./shape-visual"

const SHAPE_ICONS: Record<CanvasShape, LucideIcon> = {
  rectangle: RectangleHorizontal,
  diamond: Diamond,
  circle: Circle,
  pill: Pill,
  cylinder: Cylinder,
  hexagon: Hexagon,
}

export interface ShapePanelProps {
  onInsertShape: (shape: CanvasShape) => void
}

export function ShapePanel({ onInsertShape }: ShapePanelProps) {
  const previewRefs =
    useRef<Partial<Record<CanvasShape, HTMLDivElement | null>>>({})

  function handleDragStart(
    event: DragEvent<HTMLButtonElement>,
    shape: CanvasShape
  ) {
    event.dataTransfer.setData(
      SHAPE_DRAG_MIME,
      JSON.stringify(getShapeDragPayload(shape))
    )
    event.dataTransfer.effectAllowed = "copy"

    const preview = previewRefs.current[shape]
    if (preview) {
      // The drop handler places the new node's top-left at the pointer, so
      // anchor the ghost the same way.
      event.dataTransfer.setDragImage(preview, 0, 0)
    }
  }

  return (
    <>
      <div
        role="toolbar"
        aria-label="Shapes"
        className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-surface/95 p-1.5 shadow-lg backdrop-blur"
      >
        {CANVAS_SHAPES.map((shape) => {
          const Icon = SHAPE_ICONS[shape]
          const label = SHAPE_DEFINITIONS[shape].label.toLowerCase()

          return (
            <Button
              key={shape}
              type="button"
              variant="ghost"
              size="icon"
              draggable
              aria-label={`Insert ${label} at canvas center`}
              title={`Drag ${label} onto canvas, or press Enter to insert at center`}
              className="cursor-grab rounded-full text-copy-secondary hover:text-copy active:cursor-grabbing"
              onClick={() => onInsertShape(shape)}
              onDragStart={(event) => handleDragStart(event, shape)}
            >
              <Icon className="size-5" aria-hidden />
            </Button>
          )
        })}
      </div>
      {/* Keep preview sources inside the viewport so the browser can capture
          them for setDragImage, but behind the opaque editor shell so users
          never see them directly. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
      >
        {CANVAS_SHAPES.map((shape) => {
          const { width, height } = SHAPE_DEFINITIONS[shape]

          return (
            <div
              key={shape}
              ref={(node) => {
                previewRefs.current[shape] = node
              }}
              className="absolute top-0 left-0 opacity-70"
              style={{ width, height }}
            >
              <ShapeVisual shape={shape} color={DEFAULT_NODE_COLOR} />
            </div>
          )
        })}
      </div>
    </>
  )
}
