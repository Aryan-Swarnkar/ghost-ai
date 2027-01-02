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
  useEffect,
  useRef,
  type DragEvent,
  type MouseEvent,
  type PointerEvent,
} from "react"

import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts"
import { useCanvasAutosave } from "@/hooks/use-canvas-autosave"
import { useCanvasLoader } from "@/hooks/use-canvas-loader"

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
import {
  CanvasLoadErrorOverlay,
  CanvasLoadingOverlay,
} from "./canvas-load-overlay"
import { CanvasNodeView } from "./canvas-node"
import { CanvasParticipants } from "./canvas-participants"
import { useCanvasSaveReporter } from "./canvas-save-status"
import { ShapePanel } from "./shape-panel"

const nodeTypes = {
  canvasNode: CanvasNodeView,
}

const edgeTypes = {
  canvasEdge: CanvasEdgeView,
}

export function Canvas({ projectId }: { projectId: string }) {
  return (
    <ReactFlowProvider>
      <CanvasFlow projectId={projectId} />
    </ReactFlowProvider>
  )
}

function CanvasFlow({ projectId }: { projectId: string }) {
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, onDelete } =
    useLiveblocksFlow<CanvasNode, CanvasEdge>({
      suspense: true,
      nodes: { initial: [] },
      edges: { initial: [] },
    })
  const loader = useCanvasLoader({ projectId, nodes, edges })
  const autosave = useCanvasAutosave({
    projectId,
    nodes,
    edges,
    baselineKey: loader.baselineKey,
    enabled: loader.status === "ready",
  })
  const isRestoring =
    loader.status === "ready" && autosave.isRestoring
  const { registerSaveNow, report } = useCanvasSaveReporter()

  useEffect(() => {
    registerSaveNow(projectId, autosave.saveNow)

    return () => {
      registerSaveNow(projectId, null)
    }
  }, [projectId, registerSaveNow, autosave.saveNow])

  useEffect(() => {
    if (loader.status === "loading" || isRestoring) {
      report(projectId, { status: "loading", error: null, canSave: false })
      return
    }

    if (loader.status === "error") {
      report(projectId, {
        status: "unavailable",
        error: null,
        canSave: false,
      })
      return
    }

    report(projectId, {
      status: autosave.status,
      error: autosave.error,
      canSave: true,
    })
  }, [
    projectId,
    loader.status,
    isRestoring,
    autosave.status,
    autosave.error,
    report,
  ])

  const { screenToFlowPosition } = useReactFlow()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const lastClientCursorRef = useRef<XYPosition | null>(null)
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
    (clientPosition: XYPosition) => {
      const cursor = screenToFlowPosition(clientPosition)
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

  const updateCursorFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const clientPosition = { x: clientX, y: clientY }
      lastClientCursorRef.current = clientPosition
      publishCursor(clientPosition)
    },
    [publishCursor]
  )

  const handleMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      updateCursorFromClient(event.clientX, event.clientY)
    },
    [updateCursorFromClient]
  )

  // React Flow's drag/pan window handlers stop mousemove propagation, so
  // pointermove keeps cursor presence live without being blocked.
  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      updateCursorFromClient(event.clientX, event.clientY)
    },
    [updateCursorFromClient]
  )

  // Reconvert the latest pointer position after the viewport transform updates
  // so drag-to-pan keeps the cursor anchored under the pointer.
  const handleMove = useCallback(() => {
    const clientCursor = lastClientCursorRef.current

    if (clientCursor) {
      publishCursor(clientCursor)
    }
  }, [publishCursor])

  const handleMouseLeave = useCallback(() => {
    lastClientCursorRef.current = null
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
        onMove={handleMove}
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
      {loader.status === "loading" || isRestoring ? (
        <CanvasLoadingOverlay
          label={
            isRestoring
              ? "Restoring saved canvas..."
              : "Loading canvas..."
          }
        />
      ) : loader.status === "error" ? (
        <CanvasLoadErrorOverlay
          message={loader.error}
          onRetry={loader.retry}
        />
      ) : null}
    </div>
  )
}
