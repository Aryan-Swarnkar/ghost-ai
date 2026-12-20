"use client"

import type { NodeProps } from "@xyflow/react"

import type { CanvasNode } from "@/types/canvas"

import { ShapeVisual } from "./shape-visual"

export function CanvasNodeView({ data, selected }: NodeProps<CanvasNode>) {
  return (
    <div className="relative h-full w-full">
      <div className="pointer-events-none absolute inset-0">
        <ShapeVisual
          shape={data.shape}
          color={data.color}
          selected={selected}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-sm leading-tight text-copy">
        {data.label}
      </div>
    </div>
  )
}
