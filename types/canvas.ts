import type { Edge, Node } from "@xyflow/react"

export interface CanvasNodeData extends Record<string, unknown> {
  label: string
  color: string
  shape: string
}

export type CanvasNode = Node<CanvasNodeData, "canvasNode">

export type CanvasEdgeData = Record<string, unknown>

export type CanvasEdge = Edge<CanvasEdgeData, "canvasEdge">
