import type { CanvasNodeData, NodeColorId, NodeColorPair } from "@/types/canvas"

export const DEFAULT_NODE_COLOR_ID: NodeColorId = "default"
export const DEFAULT_NODE_COLOR = "var(--bg-elevated)"
export const DEFAULT_NODE_TEXT_COLOR = "var(--text-primary)"

const DEFAULT_NODE_COLOR_PAIR: NodeColorPair = {
  id: DEFAULT_NODE_COLOR_ID,
  label: "Default",
  background: DEFAULT_NODE_COLOR,
  text: DEFAULT_NODE_TEXT_COLOR,
}

export const NODE_COLOR_PALETTE: readonly NodeColorPair[] = [
  DEFAULT_NODE_COLOR_PAIR,
  {
    id: "brand",
    label: "Cyan",
    background: "var(--accent-primary)",
    text: "var(--bg-base)",
  },
  {
    id: "ai",
    label: "Indigo",
    background: "var(--accent-ai)",
    text: "var(--text-primary)",
  },
  {
    id: "success",
    label: "Green",
    background: "var(--state-success)",
    text: "var(--bg-base)",
  },
  {
    id: "warning",
    label: "Amber",
    background: "var(--state-warning)",
    text: "var(--bg-base)",
  },
  {
    id: "error",
    label: "Red",
    background: "var(--state-error)",
    text: "var(--bg-base)",
  },
]

type NodeColorData = Partial<
  Pick<CanvasNodeData, "color" | "textColor" | "colorId">
>

export function getNodeColorPair(colorId: NodeColorId): NodeColorPair {
  return (
    NODE_COLOR_PALETTE.find((pair) => pair.id === colorId) ??
    DEFAULT_NODE_COLOR_PAIR
  )
}

export function resolveNodeColorPair(data: NodeColorData): NodeColorPair {
  const byId = data.colorId
    ? NODE_COLOR_PALETTE.find((pair) => pair.id === data.colorId)
    : undefined

  if (byId) {
    return byId
  }

  const byBackground = NODE_COLOR_PALETTE.find(
    (pair) => pair.background === data.color
  )

  return byBackground ?? DEFAULT_NODE_COLOR_PAIR
}

export function getNodeTextColor(data: NodeColorData): string {
  return data.textColor ?? resolveNodeColorPair(data).text
}
