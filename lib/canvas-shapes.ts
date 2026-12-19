import type { CanvasShape, ShapeDragPayload } from "@/types/canvas"

export const SHAPE_DRAG_MIME = "application/x-ghost-ai-shape"

export const DEFAULT_NODE_COLOR = "var(--bg-elevated)"

export interface ShapeDefinition {
  label: string
  width: number
  height: number
}

export const CANVAS_SHAPES: readonly CanvasShape[] = [
  "rectangle",
  "diamond",
  "circle",
  "pill",
  "cylinder",
  "hexagon",
]

export const SHAPE_DEFINITIONS: Record<CanvasShape, ShapeDefinition> = {
  rectangle: { label: "Rectangle", width: 160, height: 100 },
  diamond: { label: "Diamond", width: 160, height: 160 },
  circle: { label: "Circle", width: 100, height: 100 },
  pill: { label: "Pill", width: 160, height: 64 },
  cylinder: { label: "Cylinder", width: 128, height: 112 },
  hexagon: { label: "Hexagon", width: 144, height: 128 },
}

export function isCanvasShape(value: unknown): value is CanvasShape {
  return CANVAS_SHAPES.some((shape) => shape === value)
}

export function getShapeDragPayload(shape: CanvasShape): ShapeDragPayload {
  const { width, height } = SHAPE_DEFINITIONS[shape]
  return { shape, width, height }
}

export function parseShapeDragPayload(raw: string): ShapeDragPayload | null {
  if (!raw) {
    return null
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }

  if (typeof parsed !== "object" || parsed === null) {
    return null
  }

  const { shape, width, height } = parsed as Record<string, unknown>

  if (!isCanvasShape(shape)) {
    return null
  }

  if (!isPositiveFiniteNumber(width) || !isPositiveFiniteNumber(height)) {
    return null
  }

  return { shape, width, height }
}

function isPositiveFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
}

let nodeCounter = 0

export function createCanvasNodeId(shape: CanvasShape): string {
  nodeCounter += 1
  return `${shape}-${Date.now()}-${nodeCounter}`
}
