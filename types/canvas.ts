import type { Edge, Node } from "@xyflow/react"

export type CanvasShape =
  | "rectangle"
  | "diamond"
  | "circle"
  | "pill"
  | "cylinder"
  | "hexagon"

export interface ShapeDragPayload {
  shape: CanvasShape
  width: number
  height: number
}

export type NodeColorId =
  | "default"
  | "brand"
  | "ai"
  | "success"
  | "warning"
  | "error"

export interface NodeColorPair {
  id: NodeColorId
  label: string
  background: string
  text: string
}

export interface CanvasNodeData extends Record<string, unknown> {
  label: string
  color: string
  textColor: string
  colorId: NodeColorId
  shape: CanvasShape
}

export type CanvasNode = Node<CanvasNodeData, "canvasNode">

export interface CanvasEdgeData extends Record<string, unknown> {
  label: string
}

export type CanvasEdge = Edge<CanvasEdgeData, "canvasEdge">
