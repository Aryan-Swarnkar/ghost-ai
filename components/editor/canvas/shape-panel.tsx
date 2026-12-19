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
import type { DragEvent } from "react"

import { Button } from "@/components/ui/button"
import {
  CANVAS_SHAPES,
  getShapeDragPayload,
  SHAPE_DEFINITIONS,
  SHAPE_DRAG_MIME,
} from "@/lib/canvas-shapes"
import type { CanvasShape } from "@/types/canvas"

const SHAPE_ICONS: Record<CanvasShape, LucideIcon> = {
  rectangle: RectangleHorizontal,
  diamond: Diamond,
  circle: Circle,
  pill: Pill,
  cylinder: Cylinder,
  hexagon: Hexagon,
}

export function ShapePanel() {
  function handleDragStart(
    event: DragEvent<HTMLButtonElement>,
    shape: CanvasShape
  ) {
    event.dataTransfer.setData(
      SHAPE_DRAG_MIME,
      JSON.stringify(getShapeDragPayload(shape))
    )
    event.dataTransfer.effectAllowed = "copy"
  }

  return (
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
            aria-label={`Drag ${label} onto canvas`}
            title={`Drag ${label} onto canvas`}
            className="cursor-grab rounded-full text-copy-secondary hover:text-copy active:cursor-grabbing"
            onDragStart={(event) => handleDragStart(event, shape)}
          >
            <Icon className="size-5" aria-hidden />
          </Button>
        )
      })}
    </div>
  )
}
