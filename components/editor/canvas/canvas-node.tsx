"use client"

import type { NodeProps } from "@xyflow/react"

import { cn } from "@/lib/utils"
import type { CanvasNode } from "@/types/canvas"

export function CanvasNodeView({ data, selected }: NodeProps<CanvasNode>) {
  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center rounded-xl border border-line px-3 text-center text-sm text-copy",
        selected && "border-brand"
      )}
      style={{ backgroundColor: data.color }}
    >
      {data.label}
    </div>
  )
}
