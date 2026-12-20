"use client"

import { NodeResizer, useReactFlow, type NodeProps } from "@xyflow/react"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type SyntheticEvent,
} from "react"

import type { CanvasNode } from "@/types/canvas"

import { ShapeVisual } from "./shape-visual"

const MIN_NODE_WIDTH = 80
const MIN_NODE_HEIGHT = 48
const NODE_LABEL_PLACEHOLDER = "Add label"

const RESIZE_HANDLE_STYLE: CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: 2,
  borderColor: "var(--accent-primary)",
  backgroundColor: "var(--bg-surface)",
}

const RESIZE_LINE_STYLE: CSSProperties = {
  borderColor: "var(--accent-primary)",
  opacity: 0.5,
}

export function CanvasNodeView({ id, data, selected }: NodeProps<CanvasNode>) {
  const { updateNodeData } = useReactFlow()
  const [isEditing, setIsEditing] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const hasLabel = data.label.length > 0

  const handleStartEditing = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      event.preventDefault()
      event.stopPropagation()
      setIsEditing(true)
    },
    []
  )

  const handleLabelChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      updateNodeData(id, { label: event.target.value })
    },
    [id, updateNodeData]
  )

  const handleEditingKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      event.stopPropagation()

      if (event.key === "Escape") {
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

    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    textarea.focus()
    textarea.select()
  }, [isEditing])

  useEffect(() => {
    if (!isEditing) {
      return
    }

    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    textarea.style.height = "auto"
    textarea.style.height = `${textarea.scrollHeight}px`
  }, [data.label, isEditing])

  return (
    <div className="relative h-full w-full">
      <div className="pointer-events-none absolute inset-0">
        <ShapeVisual
          shape={data.shape}
          color={data.color}
          selected={selected}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 py-2">
        {isEditing ? (
          <textarea
            ref={textareaRef}
            rows={1}
            value={data.label}
            onChange={handleLabelChange}
            onBlur={handleEditingEnd}
            onKeyDown={handleEditingKeyDown}
            onPointerDown={stopEditingEventPropagation}
            onMouseDown={stopEditingEventPropagation}
            onTouchStart={stopEditingEventPropagation}
            onDoubleClick={stopEditingEventPropagation}
            onWheel={stopEditingEventPropagation}
            placeholder={NODE_LABEL_PLACEHOLDER}
            aria-label="Node label"
            className="nodrag nopan nowheel pointer-events-auto block max-h-full w-full resize-none overflow-y-auto rounded-lg bg-page/80 px-0 py-1 text-center text-sm leading-tight break-words whitespace-pre-wrap text-copy shadow-none ring-1 ring-brand/60 outline-none select-text placeholder:text-copy-muted"
          />
        ) : (
          <div
            onDoubleClick={handleStartEditing}
            className="nopan pointer-events-auto max-h-full max-w-full cursor-text select-none overflow-hidden rounded-sm text-center text-sm leading-tight break-words whitespace-pre-wrap text-copy"
          >
            {hasLabel ? (
              data.label
            ) : (
              <span className="text-copy-muted">{NODE_LABEL_PLACEHOLDER}</span>
            )}
          </div>
        )}
      </div>
      <NodeResizer
        nodeId={id}
        isVisible={selected}
        minWidth={MIN_NODE_WIDTH}
        minHeight={MIN_NODE_HEIGHT}
        handleStyle={RESIZE_HANDLE_STYLE}
        lineStyle={RESIZE_LINE_STYLE}
      />
    </div>
  )
}
