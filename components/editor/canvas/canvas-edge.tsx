"use client"

import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  useReactFlow,
  type EdgeProps,
} from "@xyflow/react"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type SyntheticEvent,
} from "react"

import {
  CANVAS_EDGE_ACTIVE_STROKE,
  CANVAS_EDGE_BORDER_RADIUS,
  CANVAS_EDGE_INTERACTION_WIDTH,
  CANVAS_EDGE_REST_OPACITY,
  CANVAS_EDGE_REST_STROKE,
  CANVAS_EDGE_STROKE_WIDTH,
} from "@/lib/canvas-edges"
import { cn } from "@/lib/utils"
import type { CanvasEdge } from "@/types/canvas"

const EDGE_LABEL_PLACEHOLDER = "Add label"

export function CanvasEdgeView({
  id,
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  data,
  selected,
  markerEnd,
  style,
}: EdgeProps<CanvasEdge>) {
  const { updateEdgeData } = useReactFlow()
  const [isHovered, setIsHovered] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const label = data?.label ?? ""
  const isActive = isHovered || Boolean(selected)

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: CANVAS_EDGE_BORDER_RADIUS,
  })

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true)
  }, [])

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false)
  }, [])

  const handleStartEditing = useCallback((event: SyntheticEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setIsEditing(true)
  }, [])

  const handleLabelKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      event.stopPropagation()

      if (event.key === "Enter" || event.key === " ") {
        handleStartEditing(event)
      }
    },
    [handleStartEditing]
  )

  const handleLabelClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation()

      if (event.detail === 0) {
        handleStartEditing(event)
      }
    },
    [handleStartEditing]
  )

  const handleLabelChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      updateEdgeData(id, { label: event.target.value })
    },
    [id, updateEdgeData]
  )

  const handleInputKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      event.stopPropagation()

      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault()
        event.currentTarget.blur()
        setIsEditing(false)
      }
    },
    []
  )

  const handleEditingEnd = useCallback(() => {
    setIsEditing(false)
  }, [])

  const stopEditingEventPropagation = useCallback(
    (event: SyntheticEvent) => {
      event.stopPropagation()
    },
    []
  )

  useEffect(() => {
    if (!isEditing) {
      return
    }

    const input = inputRef.current
    if (!input) {
      return
    }

    input.focus()
    input.select()
  }, [isEditing])

  return (
    <>
      <g
        className="nopan"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onDoubleClick={handleStartEditing}
      >
        <BaseEdge
          id={id}
          path={edgePath}
          markerEnd={markerEnd}
          interactionWidth={CANVAS_EDGE_INTERACTION_WIDTH}
          style={{
            ...style,
            stroke: isActive
              ? CANVAS_EDGE_ACTIVE_STROKE
              : CANVAS_EDGE_REST_STROKE,
            strokeWidth: CANVAS_EDGE_STROKE_WIDTH,
            strokeLinecap: "round",
            strokeLinejoin: "round",
            opacity: isActive ? 1 : CANVAS_EDGE_REST_OPACITY,
            transition: "stroke 120ms ease, opacity 120ms ease",
          }}
        />
      </g>
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan"
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: isEditing || label.length > 0 ? "all" : "none",
          }}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onDoubleClick={handleStartEditing}
        >
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={label}
              onChange={handleLabelChange}
              onBlur={handleEditingEnd}
              onKeyDown={handleInputKeyDown}
              onPointerDown={stopEditingEventPropagation}
              onMouseDown={stopEditingEventPropagation}
              onTouchStart={stopEditingEventPropagation}
              onClick={stopEditingEventPropagation}
              onDoubleClick={stopEditingEventPropagation}
              onWheel={stopEditingEventPropagation}
              placeholder={EDGE_LABEL_PLACEHOLDER}
              aria-label="Edge label"
              className="nodrag nopan nowheel nokey w-40 rounded-lg border border-line bg-page/95 px-2 py-1 text-center text-xs leading-tight text-copy shadow-lg ring-1 ring-brand/60 outline-none select-text placeholder:text-copy-muted"
            />
          ) : (
            <button
              type="button"
              onDoubleClick={handleStartEditing}
              onKeyDown={handleLabelKeyDown}
              onClick={handleLabelClick}
              className={cn(
                "nodrag nopan nowheel nokey max-w-48 cursor-text truncate rounded-md border border-line bg-surface/95 px-2 py-0.5 text-xs leading-tight shadow-sm select-none",
                label.length > 0 ? "text-copy" : "text-copy-muted",
                label.length === 0 && "opacity-0 focus-visible:opacity-100"
              )}
            >
              {label.length > 0 ? label : EDGE_LABEL_PLACEHOLDER}
            </button>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}
