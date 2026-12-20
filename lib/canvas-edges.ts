import { MarkerType, type DefaultEdgeOptions } from "@xyflow/react"

export const CANVAS_EDGE_TYPE = "canvasEdge"
export const CANVAS_EDGE_STROKE_WIDTH = 1.5
export const CANVAS_EDGE_REST_STROKE = "var(--text-secondary)"
export const CANVAS_EDGE_ACTIVE_STROKE = "var(--text-primary)"
export const CANVAS_EDGE_REST_OPACITY = 0.6
export const CANVAS_EDGE_INTERACTION_WIDTH = 24
export const CANVAS_EDGE_BORDER_RADIUS = 4

export const DEFAULT_CANVAS_EDGE_OPTIONS: DefaultEdgeOptions = {
  type: CANVAS_EDGE_TYPE,
  data: { label: "" },
  style: {
    stroke: CANVAS_EDGE_REST_STROKE,
    strokeWidth: CANVAS_EDGE_STROKE_WIDTH,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: CANVAS_EDGE_REST_STROKE,
    width: 16,
    height: 16,
  },
}
