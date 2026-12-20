import { cn } from "@/lib/utils"
import type { CanvasShape } from "@/types/canvas"

export interface ShapeVisualProps {
  shape: CanvasShape
  color: string
  selected?: boolean
  className?: string
}

export function ShapeVisual({
  shape,
  color,
  selected = false,
  className,
}: ShapeVisualProps) {
  if (shape === "rectangle" || shape === "pill" || shape === "circle") {
    return (
      <div
        aria-hidden
        className={cn(
          "h-full w-full border transition-colors",
          shape === "rectangle" ? "rounded-xl" : "rounded-full",
          selected ? "border-brand" : "border-line",
          className
        )}
        style={{ backgroundColor: color }}
      />
    )
  }

  const stroke = selected ? "var(--accent-primary)" : "var(--border-default)"
  const strokeProps = {
    stroke,
    strokeWidth: 1,
    strokeLinejoin: "round" as const,
    vectorEffect: "non-scaling-stroke" as const,
  }
  const fillStyle = { fill: color }

  return (
    <svg
      aria-hidden
      className={cn("h-full w-full overflow-visible", className)}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {shape === "diamond" ? (
        <polygon
          points="50,0 100,50 50,100 0,50"
          style={fillStyle}
          {...strokeProps}
        />
      ) : null}
      {shape === "hexagon" ? (
        <polygon
          points="50,0 100,25 100,75 50,100 0,75 0,25"
          style={fillStyle}
          {...strokeProps}
        />
      ) : null}
      {shape === "cylinder" ? (
        <>
          <path
            d="M0 16C0 7.163 22.386 0 50 0C77.614 0 100 7.163 100 16V84C100 92.837 77.614 100 50 100C22.386 100 0 92.837 0 84Z"
            style={fillStyle}
            {...strokeProps}
          />
          <ellipse
            cx="50"
            cy="16"
            rx="50"
            ry="16"
            fill="none"
            {...strokeProps}
          />
        </>
      ) : null}
    </svg>
  )
}
