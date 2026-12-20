"use client"

import { NodeToolbar, Position } from "@xyflow/react"
import { useCallback, type CSSProperties, type SyntheticEvent } from "react"

import { NODE_COLOR_PALETTE } from "@/lib/canvas-colors"
import { cn } from "@/lib/utils"
import type { NodeColorId } from "@/types/canvas"

const TOOLBAR_OFFSET = 10

export interface NodeColorToolbarProps {
  activeColorId: NodeColorId
  isVisible: boolean
  onSelectColor: (colorId: NodeColorId) => void
}

export function NodeColorToolbar({
  activeColorId,
  isVisible,
  onSelectColor,
}: NodeColorToolbarProps) {
  const stopCanvasInteraction = useCallback((event: SyntheticEvent) => {
    event.stopPropagation()
  }, [])

  return (
    <NodeToolbar
      isVisible={isVisible}
      position={Position.Top}
      offset={TOOLBAR_OFFSET}
      role="toolbar"
      aria-label="Node colors"
      className="nodrag nopan nowheel nokey flex items-center gap-1.5 rounded-full border border-line bg-surface/95 p-1.5 shadow-lg backdrop-blur"
      onPointerDown={stopCanvasInteraction}
      onMouseDown={stopCanvasInteraction}
      onTouchStart={stopCanvasInteraction}
      onClick={stopCanvasInteraction}
      onDoubleClick={stopCanvasInteraction}
      onWheel={stopCanvasInteraction}
      onKeyDown={stopCanvasInteraction}
    >
      {NODE_COLOR_PALETTE.map((pair) => {
        const isActive = pair.id === activeColorId
        const swatchStyle = {
          backgroundColor: pair.background,
          color: pair.text,
          "--swatch-glow": `0 0 0 1px ${pair.text}, 0 0 8px ${pair.text}`,
        } as CSSProperties

        return (
          <button
            key={pair.id}
            type="button"
            aria-label={`${pair.label} node color`}
            aria-pressed={isActive}
            title={pair.label}
            onClick={(event) => {
              event.stopPropagation()
              onSelectColor(pair.id)
            }}
            className={cn(
              "flex size-6 cursor-pointer items-center justify-center rounded-full border border-line-subtle text-[10px] leading-none font-semibold tracking-tight transition-[box-shadow,transform] duration-150 hover:[box-shadow:var(--swatch-glow)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand",
              isActive && "scale-110 outline-2 outline-offset-2 outline-copy"
            )}
            style={swatchStyle}
          >
            <span aria-hidden className="select-none">
              Aa
            </span>
          </button>
        )
      })}
    </NodeToolbar>
  )
}
