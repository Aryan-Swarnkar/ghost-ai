"use client"

import {
  useCanRedo,
  useCanUndo,
  useRedo,
  useUndo,
  useUpdateMyPresence,
} from "@liveblocks/react"
import { useLiveblocksFlow } from "@liveblocks/react-flow"
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type XYPosition,
} from "@xyflow/react"
import {
  useCallback,
  useRef,
  type DragEvent,
  type MouseEvent,
  type PointerEvent,
} from "react"

import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts"

import {
  DEFAULT_NODE_COLOR,
  DEFAULT_NODE_COLOR_ID,
  DEFAULT_NODE_TEXT_COLOR,
} from "@/lib/canvas-colors"
import { DEFAULT_CANVAS_EDGE_OPTIONS } from "@/lib/canvas-edges"
import {
  createCanvasNodeId,
  parseShapeDragPayload,
  SHAPE_DEFINITIONS,
  SHAPE_DRAG_MIME,
} from "@/lib/canvas-shapes"
import type {
  CanvasEdge,
  CanvasNode,
  CanvasShape,
  ShapeDragPayload,
} from "@/types/canvas"

import { CanvasControls } from "./canvas-controls"
import { CanvasCursors } from "./canvas-cursors"
import { CanvasEdgeView } from "./canvas-edge"
import { CanvasNodeView } from "./canvas-node"
import { CanvasParticipants } from "./canvas-participants"
import { ShapePanel } from "./shape-panel"

const nodeTypes = {
  canvasNode: CanvasNodeView,
}

const edgeTypes = {
  canvasEdge: CanvasEdgeView,
}

export function Canvas() {
  return (
    <ReactFlowProvider>
      <CanvasFlow />
    </ReactFlowProvider>
  )
}

function CanvasFlow() {
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, onDelete } =
    useLiveblocksFlow<CanvasNode, CanvasEdge>({
      suspense: true,
      nodes: { initial: [] },
      edges: { initial: [] },
    })
  const { screenToFlowPosition } = useReactFlow()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const lastCursorRef = useRef<XYPosition | null>(null)
  const updateMyPresence = useUpdateMyPresence()
  const undo = useUndo()
  const redo = useRedo()
  const canUndo = useCanUndo()
  const canRedo = useCanRedo()

  useKeyboardShortcuts({ undo, redo })

  const handleConnect = useCallback(
    (connection: Connection) => {
      const isDuplicate = edges.some(
        (edge) =>
          edge.source === connection.source &&
          edge.target === connection.target &&
          (edge.sourceHandle ?? null) === (connection.sourceHandle ?? null) &&
          (edge.targetHandle ?? null) === (connection.targetHandle ?? null)
      )

      if (isDuplicate) {
        return
      }

      onConnect(connection)
    },
    [edges, onConnect]
  )

  const addShapeNode = useCallback(
    (
      shape: CanvasShape,
      position: XYPosition,
      size: Pick<ShapeDragPayload, "width" | "height">
    ) => {
      const node: CanvasNode = {
        id: createCanvasNodeId(shape),
        type: "canvasNode",
        position,
        width: size.width,
        height: size.height,
        data: {
          label: "",
          color: DEFAULT_NODE_COLOR,
          textColor: DEFAULT_NODE_TEXT_COLOR,
          colorId: DEFAULT_NODE_COLOR_ID,
          shape,
        },
      }

      onNodesChange([{ type: "add", item: node }])
    },
    [onNodesChange]
  )

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes(SHAPE_DRAG_MIME)) {
      return
    }

    event.preventDefault()
    event.dataTransfer.dropEffect = "copy"
  }, [])

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()

      const payload = parseShapeDragPayload(
        event.dataTransfer.getData(SHAPE_DRAG_MIME)
      )

      if (!payload) {
        return
      }

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })

      addShapeNode(payload.shape, position, payload)
    },
    [addShapeNode, screenToFlowPosition]
  )

  const handleInsertShape = useCallback(
    (shape: CanvasShape) => {
      const wrapper = wrapperRef.current
      if (!wrapper) {
        return
      }

      const rect = wrapper.getBoundingClientRect()
      const center = screenToFlowPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      })
      const { width, height } = SHAPE_DEFINITIONS[shape]

      addShapeNode(
        shape,
        { x: center.x - width / 2, y: center.y - height / 2 },
        { width, height }
      )
    },
    [addShapeNode, screenToFlowPosition]
  )

  const publishCursor = useCallback(
    (clientX: number, clientY: number) => {
      const cursor = screenToFlowPosition({ x: clientX, y: clientY })
      const previousCursor = lastCursorRef.current

      if (
        previousCursor &&
        previousCursor.x === cursor.x &&
        previousCursor.y === cursor.y
      ) {
        return
      }

      lastCursorRef.current = cursor
      updateMyPresence({ cursor })
    },
    [screenToFlowPosition, updateMyPresence]
  )

  const handleMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      publishCursor(event.clientX, event.clientY)
    },
    [publishCursor]
  )

  // React Flow's drag/pan window handlers stop mousemove propagation, so
  // pointermove keeps cursor presence live without being blocked.
  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      publishCursor(event.clientX, event.clientY)
    },
    [publishCursor]
  )

  const handleMouseLeave = useCallback(() => {
    lastCursorRef.current = null
    updateMyPresence({ cursor: null })
  }, [updateMyPresence])

  return (
    <div
      ref={wrapperRef}
      className="relative h-full w-full"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <ReactFlow<CanvasNode, CanvasEdge>
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={handleConnect}
        onDelete={onDelete}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onPointerMove={handlePointerMove}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={DEFAULT_CANVAS_EDGE_OPTIONS}
        connectionMode={ConnectionMode.Loose}
        fitView
        colorMode="dark"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="var(--border-default)"
          bgColor="var(--bg-base)"
        />
      </ReactFlow>
      <CanvasCursors />
      <ShapePanel onInsertShape={handleInsertShape} />
      <CanvasControls
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
      />
      <CanvasParticipants />
    </div>
  )
}
