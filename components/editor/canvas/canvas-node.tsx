"use client"

import {
  Handle,
  NodeResizer,
  Position,
  useReactFlow,
  type NodeProps,
} from "@xyflow/react"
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

import {
  getNodeColorPair,
  getNodeTextColor,
  resolveNodeColorPair,
} from "@/lib/canvas-colors"
import { cn } from "@/lib/utils"
import type { CanvasNode, NodeColorId } from "@/types/canvas"

import { NodeColorToolbar } from "./node-color-toolbar"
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

const LABEL_EDITOR_STYLE: CSSProperties = {
  backgroundColor:
    "color-mix(in srgb, var(--node-bg-color) 88%, transparent)",
}

const NODE_HANDLES = [
  { id: "top", position: Position.Top },
  { id: "right", position: Position.Right },
  { id: "bottom", position: Position.Bottom },
  { id: "left", position: Position.Left },
] as const

const CONNECTION_HANDLE_STYLE: CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: 9999,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: "var(--border-default)",
  backgroundColor: "var(--text-primary)",
  zIndex: 10,
}

export function CanvasNodeView({ id, data, selected }: NodeProps<CanvasNode>) {
  const { updateNodeData } = useReactFlow()
  const [isEditing, setIsEditing] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const hasLabel = data.label.length > 0
  const activeColorPair = resolveNodeColorPair(data)
  const nodeTextColor = getNodeTextColor(data)
  const labelOverlayStyle = {
    color: nodeTextColor,
    "--node-bg-color": data.color,
    "--node-text-color": nodeTextColor,
  } as CSSProperties

  const handleStartEditing = useCallback(
    (
      event:
        | MouseEvent<HTMLButtonElement>
        | KeyboardEvent<HTMLButtonElement>
    ) => {
      event.preventDefault()
      event.stopPropagation()
      setIsEditing(true)
    },
    []
  )

  const handleLabelKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        handleStartEditing(event)
      }
    },
    [handleStartEditing]
  )

  const handleLabelClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      if (event.detail === 0) {
        handleStartEditing(event)
      }
    },
    [handleStartEditing]
  )

  const handleLabelChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      updateNodeData(id, { label: event.target.value })
    },
    [id, updateNodeData]
  )

  const handleSelectColor = useCallback(
    (colorId: NodeColorId) => {
      const pair = getNodeColorPair(colorId)

      updateNodeData(id, {
        color: pair.background,
        textColor: pair.text,
        colorId: pair.id,
      })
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
    <div className="group relative h-full w-full">
      <div className="pointer-events-none absolute inset-0">
        <ShapeVisual
          shape={data.shape}
          color={data.color}
          selected={selected}
        />
      </div>
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 py-2"
        style={labelOverlayStyle}
      >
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
            style={LABEL_EDITOR_STYLE}
            className="nodrag nopan nowheel pointer-events-auto block max-h-full w-full resize-none overflow-y-auto rounded-lg px-0 py-1 text-center text-sm leading-tight break-words whitespace-pre-wrap shadow-none ring-1 ring-brand/60 outline-none select-text placeholder:text-[color:var(--node-text-color)] placeholder:opacity-60"
          />
        ) : (
          <button
            type="button"
            onDoubleClick={handleStartEditing}
            onKeyDown={handleLabelKeyDown}
            onClick={handleLabelClick}
            className="nopan nokey pointer-events-auto block max-h-full max-w-full cursor-text appearance-none select-none overflow-hidden rounded-sm border-0 bg-transparent p-0 text-center text-sm leading-tight break-words whitespace-pre-wrap"
          >
            {hasLabel ? (
              data.label
            ) : (
              <span style={{ opacity: 0.6 }}>{NODE_LABEL_PLACEHOLDER}</span>
            )}
          </button>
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
      <NodeColorToolbar
        activeColorId={activeColorPair.id}
        isVisible={selected}
        onSelectColor={handleSelectColor}
      />
      {NODE_HANDLES.map((handle) => (
        <Handle
          key={handle.id}
          id={handle.id}
          type="source"
          position={handle.position}
          style={CONNECTION_HANDLE_STYLE}
          className={cn(
            "transition-opacity duration-150",
            selected
              ? "opacity-100"
              : "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
          )}
        />
      ))}
    </div>
  )
}
