import { DEFAULT_CANVAS_EDGE_OPTIONS } from "@/lib/canvas-edges"
import {
  getNodeColorPair,
  NODE_COLOR_PALETTE,
  resolveNodeColorPair,
} from "@/lib/canvas-colors"
import { isCanvasShape } from "@/lib/canvas-shapes"
import type {
  CanvasEdge,
  CanvasNode,
  CanvasShape,
  NodeColorId,
} from "@/types/canvas"

export const CANVAS_SNAPSHOT_VERSION = 1
export const MAX_CANVAS_SNAPSHOT_BYTES = 512 * 1024
export const MAX_CANVAS_REQUEST_BYTES = MAX_CANVAS_SNAPSHOT_BYTES + 16 * 1024
export const MAX_CANVAS_NODES = 1000
export const MAX_CANVAS_EDGES = 2000

const MAX_NODE_ID_LENGTH = 256
const MAX_EDGE_ID_LENGTH = 1024
const MAX_LABEL_LENGTH = 10_000
const MAX_COORDINATE = 10_000_000
const MAX_DIMENSION = 1_000_000

export type CanvasHandle = "top" | "right" | "bottom" | "left"

export interface CanvasSnapshotNodeData {
  label: string
  color: string
  textColor: string
  colorId: NodeColorId
  shape: CanvasShape
}

export interface CanvasSnapshotNode {
  id: string
  type: "canvasNode"
  position: { x: number; y: number }
  width: number
  height: number
  data: CanvasSnapshotNodeData
}

export interface CanvasSnapshotEdge {
  id: string
  type: "canvasEdge"
  source: string
  target: string
  sourceHandle?: CanvasHandle
  targetHandle?: CanvasHandle
  data: { label: string }
}

export interface CanvasSnapshot {
  version: 1
  nodes: CanvasSnapshotNode[]
  edges: CanvasSnapshotEdge[]
}

const CANVAS_HANDLES: readonly CanvasHandle[] = [
  "top",
  "right",
  "bottom",
  "left",
]

const NODE_COLOR_IDS = new Set<string>(
  NODE_COLOR_PALETTE.map((color) => color.id)
)

export function createEmptyCanvasSnapshot(): CanvasSnapshot {
  return { version: CANVAS_SNAPSHOT_VERSION, nodes: [], edges: [] }
}

export function isCanvasSnapshotEmpty(snapshot: CanvasSnapshot): boolean {
  return snapshot.nodes.length === 0 && snapshot.edges.length === 0
}

export function isCanvasHandle(value: unknown): value is CanvasHandle {
  return (
    typeof value === "string" &&
    CANVAS_HANDLES.some((handle) => handle === value)
  )
}

export function parseCanvasSnapshot(value: unknown): CanvasSnapshot | null {
  if (!isPlainRecord(value)) {
    return null
  }

  if (value.version !== CANVAS_SNAPSHOT_VERSION) {
    return null
  }

  if (!Array.isArray(value.nodes) || !Array.isArray(value.edges)) {
    return null
  }

  if (
    value.nodes.length > MAX_CANVAS_NODES ||
    value.edges.length > MAX_CANVAS_EDGES
  ) {
    return null
  }

  const nodes: CanvasSnapshotNode[] = []
  const nodeIds = new Set<string>()

  for (const rawNode of value.nodes) {
    const node = parseSnapshotNode(rawNode)

    if (!node || nodeIds.has(node.id)) {
      return null
    }

    nodeIds.add(node.id)
    nodes.push(node)
  }

  const edges: CanvasSnapshotEdge[] = []
  const edgeIds = new Set<string>()

  for (const rawEdge of value.edges) {
    const edge = parseSnapshotEdge(rawEdge, nodeIds)

    if (!edge || edgeIds.has(edge.id)) {
      return null
    }

    edgeIds.add(edge.id)
    edges.push(edge)
  }

  return { version: CANVAS_SNAPSHOT_VERSION, nodes, edges }
}

export function createCanvasSnapshotFromFlow(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): CanvasSnapshot | null {
  const nodeIds = new Set(nodes.map((node) => node.id))

  return parseCanvasSnapshot({
    version: CANVAS_SNAPSHOT_VERSION,
    nodes: nodes.map((node) => {
      const data = node.data
      const colorPair = resolveNodeColorPair(data ?? {})

      return {
        id: node.id,
        type: node.type,
        position: {
          x: node.position?.x,
          y: node.position?.y,
        },
        width: node.width,
        height: node.height,
        data: data
          ? {
              label: data.label,
              color: colorPair.background,
              textColor: colorPair.text,
              colorId: colorPair.id,
              shape: data.shape,
            }
          : undefined,
      }
    }),
    edges: edges
      .filter(
        (edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)
      )
      .map((edge) => ({
        id: edge.id,
        type: edge.type,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle,
        targetHandle: edge.targetHandle,
        data: {
          label: typeof edge.data?.label === "string" ? edge.data.label : "",
        },
      })),
  })
}

export function hasDanglingCanvasEdges(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): boolean {
  const nodeIds = new Set(nodes.map((node) => node.id))

  return edges.some(
    (edge) => !nodeIds.has(edge.source) || !nodeIds.has(edge.target)
  )
}

export function canvasSnapshotToFlow(snapshot: CanvasSnapshot): {
  nodes: CanvasNode[]
  edges: CanvasEdge[]
} {
  return {
    nodes: snapshot.nodes.map((node) => ({
      id: node.id,
      type: "canvasNode",
      position: { x: node.position.x, y: node.position.y },
      width: node.width,
      height: node.height,
      data: {
        label: node.data.label,
        color: node.data.color,
        textColor: node.data.textColor,
        colorId: node.data.colorId,
        shape: node.data.shape,
      },
    })),
    edges: snapshot.edges.map(
      (edge): CanvasEdge => ({
        ...DEFAULT_CANVAS_EDGE_OPTIONS,
        id: edge.id,
        type: "canvasEdge",
        source: edge.source,
        target: edge.target,
        ...(edge.sourceHandle ? { sourceHandle: edge.sourceHandle } : {}),
        ...(edge.targetHandle ? { targetHandle: edge.targetHandle } : {}),
        data: { label: edge.data.label },
      })
    ),
  }
}

export function getCanvasSnapshotKey(snapshot: CanvasSnapshot): string {
  const nodes = [...snapshot.nodes]
    .sort((a, b) => compareStrings(a.id, b.id))
    .map((node) => ({
      id: node.id,
      type: node.type,
      position: { x: node.position.x, y: node.position.y },
      width: node.width,
      height: node.height,
      data: {
        label: node.data.label,
        color: node.data.color,
        textColor: node.data.textColor,
        colorId: node.data.colorId,
        shape: node.data.shape,
      },
    }))

  const edges = [...snapshot.edges]
    .sort((a, b) => compareStrings(a.id, b.id))
    .map((edge) => ({
      id: edge.id,
      type: edge.type,
      source: edge.source,
      target: edge.target,
      ...(edge.sourceHandle ? { sourceHandle: edge.sourceHandle } : {}),
      ...(edge.targetHandle ? { targetHandle: edge.targetHandle } : {}),
      data: { label: edge.data.label },
    }))

  return JSON.stringify({ version: snapshot.version, nodes, edges })
}

export function serializeCanvasSnapshot(snapshot: CanvasSnapshot): string {
  return JSON.stringify(snapshot)
}

export function getCanvasSnapshotByteLength(snapshot: CanvasSnapshot): number {
  return new TextEncoder().encode(serializeCanvasSnapshot(snapshot)).byteLength
}

function parseSnapshotNode(value: unknown): CanvasSnapshotNode | null {
  if (!isPlainRecord(value)) {
    return null
  }

  if (value.type !== "canvasNode") {
    return null
  }

  if (!isValidNodeId(value.id)) {
    return null
  }

  const position = value.position
  if (!isPlainRecord(position)) {
    return null
  }

  const x = position.x
  const y = position.y

  if (!isCoordinate(x) || !isCoordinate(y)) {
    return null
  }

  if (!isDimension(value.width) || !isDimension(value.height)) {
    return null
  }

  const data = value.data
  if (!isPlainRecord(data)) {
    return null
  }

  if (!isValidLabel(data.label)) {
    return null
  }

  if (
    typeof data.colorId !== "string" ||
    !NODE_COLOR_IDS.has(data.colorId)
  ) {
    return null
  }

  if (!isCanvasShape(data.shape)) {
    return null
  }

  const colorId = data.colorId as NodeColorId
  const colorPair = getNodeColorPair(colorId)

  if (
    data.color !== colorPair.background ||
    data.textColor !== colorPair.text
  ) {
    return null
  }

  return {
    id: value.id,
    type: "canvasNode",
    position: { x, y },
    width: value.width,
    height: value.height,
    data: {
      label: data.label,
      color: colorPair.background,
      textColor: colorPair.text,
      colorId,
      shape: data.shape,
    },
  }
}

function parseSnapshotEdge(
  value: unknown,
  nodeIds: ReadonlySet<string>
): CanvasSnapshotEdge | null {
  if (!isPlainRecord(value)) {
    return null
  }

  if (value.type !== "canvasEdge") {
    return null
  }

  if (!isValidEdgeId(value.id)) {
    return null
  }

  if (
    !isValidNodeId(value.source) ||
    !isValidNodeId(value.target) ||
    !nodeIds.has(value.source) ||
    !nodeIds.has(value.target)
  ) {
    return null
  }

  const sourceHandle = parseOptionalHandle(value.sourceHandle)
  const targetHandle = parseOptionalHandle(value.targetHandle)

  if (
    (value.sourceHandle != null && sourceHandle === undefined) ||
    (value.targetHandle != null && targetHandle === undefined)
  ) {
    return null
  }

  const data = value.data
  if (!isPlainRecord(data) || !isValidLabel(data.label)) {
    return null
  }

  return {
    id: value.id,
    type: "canvasEdge",
    source: value.source,
    target: value.target,
    ...(sourceHandle ? { sourceHandle } : {}),
    ...(targetHandle ? { targetHandle } : {}),
    data: { label: data.label },
  }
}

function parseOptionalHandle(value: unknown): CanvasHandle | undefined {
  if (value == null) {
    return undefined
  }

  return isCanvasHandle(value) ? value : undefined
}

function isValidNodeId(value: unknown): value is string {
  return isBoundedIdentifier(value, MAX_NODE_ID_LENGTH)
}

function isValidEdgeId(value: unknown): value is string {
  return isBoundedIdentifier(value, MAX_EDGE_ID_LENGTH)
}

function isBoundedIdentifier(
  value: unknown,
  maxLength: number
): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    value.trim() === value &&
    value !== "__proto__" &&
    value !== "constructor" &&
    value !== "prototype" &&
    !/[\u0000-\u001f\u007f]/.test(value)
  )
}

function isValidLabel(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_LABEL_LENGTH &&
    !value.includes("\u0000")
  )
}

function isCoordinate(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Math.abs(value) <= MAX_COORDINATE
  )
}

function isDimension(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= MAX_DIMENSION
  )
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}
