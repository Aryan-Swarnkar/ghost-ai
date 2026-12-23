"use client"

import { EditorDialog } from "@/components/editor/editor-dialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { SHAPE_DEFINITIONS } from "@/lib/canvas-shapes"
import type { CanvasNode } from "@/types/canvas"

import { CANVAS_TEMPLATES, type CanvasTemplate } from "./starter-templates"

const PREVIEW_WIDTH = 240
const PREVIEW_HEIGHT = 160
const PREVIEW_PADDING = 14
const PREVIEW_EDGE_COLOR = "var(--text-secondary)"
const PREVIEW_NODE_STROKE = "var(--border-default)"

export interface StarterTemplatesModelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (template: CanvasTemplate) => void
}

interface PreviewBox {
  node: CanvasNode
  left: number
  top: number
  width: number
  height: number
  centerX: number
  centerY: number
}

function getTemplatePreviewBoxes(template: CanvasTemplate): PreviewBox[] {
  if (template.nodes.length === 0) {
    return []
  }

  const rawNodes = template.nodes.map((node) => {
    const fallback = SHAPE_DEFINITIONS[node.data.shape]

    return {
      node,
      x: node.position.x,
      y: node.position.y,
      width: node.width ?? node.measured?.width ?? fallback.width,
      height: node.height ?? node.measured?.height ?? fallback.height,
    }
  })

  const minX = Math.min(...rawNodes.map((node) => node.x))
  const minY = Math.min(...rawNodes.map((node) => node.y))
  const maxX = Math.max(...rawNodes.map((node) => node.x + node.width))
  const maxY = Math.max(...rawNodes.map((node) => node.y + node.height))
  const boundsWidth = Math.max(maxX - minX, 1)
  const boundsHeight = Math.max(maxY - minY, 1)
  const scale = Math.min(
    (PREVIEW_WIDTH - PREVIEW_PADDING * 2) / boundsWidth,
    (PREVIEW_HEIGHT - PREVIEW_PADDING * 2) / boundsHeight
  )
  const offsetX = (PREVIEW_WIDTH - boundsWidth * scale) / 2
  const offsetY = (PREVIEW_HEIGHT - boundsHeight * scale) / 2

  return rawNodes.map(({ node, x, y, width, height }) => {
    const left = offsetX + (x - minX) * scale
    const top = offsetY + (y - minY) * scale
    const scaledWidth = width * scale
    const scaledHeight = height * scale

    return {
      node,
      left,
      top,
      width: scaledWidth,
      height: scaledHeight,
      centerX: left + scaledWidth / 2,
      centerY: top + scaledHeight / 2,
    }
  })
}

function PreviewNode({ box }: { box: PreviewBox }) {
  const { node, left, top, width, height, centerX, centerY } = box
  const fillStyle = { fill: node.data.color }
  const strokeProps = {
    stroke: PREVIEW_NODE_STROKE,
    strokeWidth: 1,
  }

  switch (node.data.shape) {
    case "rectangle":
      return (
        <rect
          x={left}
          y={top}
          width={width}
          height={height}
          rx={Math.min(3, height * 0.2)}
          style={fillStyle}
          {...strokeProps}
        />
      )
    case "pill":
      return (
        <rect
          x={left}
          y={top}
          width={width}
          height={height}
          rx={height / 2}
          style={fillStyle}
          {...strokeProps}
        />
      )
    case "circle":
      return (
        <ellipse
          cx={centerX}
          cy={centerY}
          rx={width / 2}
          ry={height / 2}
          style={fillStyle}
          {...strokeProps}
        />
      )
    case "diamond":
      return (
        <polygon
          points={`${centerX},${top} ${left + width},${centerY} ${centerX},${
            top + height
          } ${left},${centerY}`}
          style={fillStyle}
          {...strokeProps}
        />
      )
    case "hexagon":
      return (
        <polygon
          points={[
            `${centerX},${top}`,
            `${left + width},${top + height * 0.25}`,
            `${left + width},${top + height * 0.75}`,
            `${centerX},${top + height}`,
            `${left},${top + height * 0.75}`,
            `${left},${top + height * 0.25}`,
          ].join(" ")}
          style={fillStyle}
          {...strokeProps}
        />
      )
    case "cylinder":
      return (
        <g
          transform={`translate(${left} ${top}) scale(${width / 100} ${
            height / 100
          })`}
        >
          <path
            d="M0 16C0 7.163 22.386 0 50 0C77.614 0 100 7.163 100 16V84C100 92.837 77.614 100 50 100C22.386 100 0 92.837 0 84Z"
            style={fillStyle}
            {...strokeProps}
            vectorEffect="non-scaling-stroke"
          />
          <ellipse
            cx="50"
            cy="16"
            rx="50"
            ry="16"
            fill="none"
            {...strokeProps}
            vectorEffect="non-scaling-stroke"
          />
        </g>
      )
    default:
      return null
  }
}

function TemplatePreview({ template }: { template: CanvasTemplate }) {
  const boxes = getTemplatePreviewBoxes(template)
  const boxesById = new Map(boxes.map((box) => [box.node.id, box]))

  return (
    <div className="border-b border-line bg-page p-2">
      <svg
        role="img"
        aria-label={`${template.name} diagram preview`}
        viewBox={`0 0 ${PREVIEW_WIDTH} ${PREVIEW_HEIGHT}`}
        width={PREVIEW_WIDTH}
        height={PREVIEW_HEIGHT}
        preserveAspectRatio="xMidYMid meet"
        className="h-auto w-full"
      >
        {template.edges.map((edge) => {
          const source = boxesById.get(edge.source)
          const target = boxesById.get(edge.target)

          if (!source || !target) {
            return null
          }

          return (
            <line
              key={edge.id}
              x1={source.centerX}
              y1={source.centerY}
              x2={target.centerX}
              y2={target.centerY}
              stroke={PREVIEW_EDGE_COLOR}
              strokeWidth={1.25}
              strokeLinecap="round"
              opacity={0.7}
            />
          )
        })}
        {boxes.map((box) => (
          <PreviewNode key={box.node.id} box={box} />
        ))}
      </svg>
    </div>
  )
}

export function StarterTemplatesModel({
  open,
  onOpenChange,
  onImport,
}: StarterTemplatesModelProps) {
  function handleImport(template: CanvasTemplate) {
    onImport(template)
    onOpenChange(false)
  }

  return (
    <EditorDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Starter templates"
      description="Choose a prebuilt system design to add to this canvas."
      className="sm:max-w-3xl"
    >
      <div className="max-h-[60vh] overflow-y-auto pr-1">
        <div className="grid gap-3 sm:grid-cols-2">
          {CANVAS_TEMPLATES.map((template) => (
            <Card
              key={template.id}
              size="sm"
              className="gap-0 overflow-hidden bg-surface py-0 text-copy ring-line/60"
            >
              <TemplatePreview template={template} />
              <div className="flex flex-1 flex-col gap-2 p-3">
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-copy">
                    {template.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-copy-muted">
                    {template.description}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="mt-auto w-full"
                  aria-label={`Import ${template.name} template`}
                  onClick={() => handleImport(template)}
                >
                  Import template
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </EditorDialog>
  )
}
