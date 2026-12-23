import { getNodeColorPair } from "@/lib/canvas-colors"
import { DEFAULT_CANVAS_EDGE_OPTIONS } from "@/lib/canvas-edges"
import { SHAPE_DEFINITIONS } from "@/lib/canvas-shapes"
import type {
  CanvasEdge,
  CanvasNode,
  CanvasShape,
  NodeColorId,
} from "@/types/canvas"

export interface CanvasTemplate {
  id: string
  name: string
  description: string
  nodes: CanvasNode[]
  edges: CanvasEdge[]
}

type HandleSide = "top" | "right" | "bottom" | "left"

function templateNode(
  id: string,
  label: string,
  shape: CanvasShape,
  colorId: NodeColorId,
  x: number,
  y: number
): CanvasNode {
  const color = getNodeColorPair(colorId)
  const { width, height } = SHAPE_DEFINITIONS[shape]

  return {
    id,
    type: "canvasNode",
    position: { x, y },
    width,
    height,
    data: {
      label,
      color: color.background,
      textColor: color.text,
      colorId: color.id,
      shape,
    },
  }
}

function templateEdge(
  source: string,
  target: string,
  label = "",
  sourceHandle: HandleSide = "right",
  targetHandle: HandleSide = "left"
): CanvasEdge {
  return {
    ...DEFAULT_CANVAS_EDGE_OPTIONS,
    id: `${source}-${target}`,
    type: "canvasEdge",
    source,
    target,
    sourceHandle,
    targetHandle,
    data: { label },
  }
}

const MICROSERVICES_TEMPLATE: CanvasTemplate = {
  id: "microservices",
  name: "Microservices",
  description:
    "Client traffic flows through an API gateway to independent services, each backed by its own data store.",
  nodes: [
    templateNode(
      "microservices-client",
      "Client",
      "rectangle",
      "brand",
      0,
      190
    ),
    templateNode(
      "microservices-gateway",
      "API Gateway",
      "hexagon",
      "brand",
      250,
      176
    ),
    templateNode(
      "microservices-auth",
      "Auth Service",
      "rectangle",
      "ai",
      510,
      40
    ),
    templateNode(
      "microservices-orders",
      "Orders Service",
      "rectangle",
      "ai",
      510,
      190
    ),
    templateNode(
      "microservices-inventory",
      "Inventory Service",
      "rectangle",
      "success",
      510,
      340
    ),
    templateNode(
      "microservices-orders-db",
      "Orders DB",
      "cylinder",
      "success",
      800,
      184
    ),
    templateNode(
      "microservices-inventory-db",
      "Inventory DB",
      "cylinder",
      "warning",
      800,
      334
    ),
  ],
  edges: [
    templateEdge("microservices-client", "microservices-gateway", "HTTPS"),
    templateEdge("microservices-gateway", "microservices-auth", "verify"),
    templateEdge("microservices-gateway", "microservices-orders", "orders"),
    templateEdge(
      "microservices-gateway",
      "microservices-inventory",
      "inventory"
    ),
    templateEdge(
      "microservices-orders",
      "microservices-orders-db",
      "reads/writes"
    ),
    templateEdge(
      "microservices-inventory",
      "microservices-inventory-db",
      "reads/writes"
    ),
    templateEdge(
      "microservices-orders",
      "microservices-inventory",
      "stock check",
      "bottom",
      "top"
    ),
  ],
}

const CICD_PIPELINE_TEMPLATE: CanvasTemplate = {
  id: "ci-cd-pipeline",
  name: "CI/CD Pipeline",
  description:
    "A build pipeline that tests an artifact, requests approval, and promotes it to production.",
  nodes: [
    templateNode("ci-cd-commit", "Commit", "rectangle", "default", 0, 40),
    templateNode("ci-cd-build", "Build", "pill", "brand", 230, 58),
    templateNode("ci-cd-test", "Test", "diamond", "warning", 460, 10),
    templateNode("ci-cd-package", "Package", "cylinder", "ai", 690, 34),
    templateNode("ci-cd-staging", "Staging", "rectangle", "brand", 674, 270),
    templateNode("ci-cd-approval", "Approval", "pill", "ai", 450, 288),
    templateNode(
      "ci-cd-production",
      "Production",
      "hexagon",
      "success",
      230,
      256
    ),
  ],
  edges: [
    templateEdge("ci-cd-commit", "ci-cd-build", "push"),
    templateEdge("ci-cd-build", "ci-cd-test", "run"),
    templateEdge("ci-cd-test", "ci-cd-package", "artifact"),
    templateEdge(
      "ci-cd-package",
      "ci-cd-staging",
      "release",
      "bottom",
      "top"
    ),
    templateEdge(
      "ci-cd-staging",
      "ci-cd-approval",
      "request",
      "left",
      "right"
    ),
    templateEdge(
      "ci-cd-approval",
      "ci-cd-production",
      "approve & deploy",
      "left",
      "right"
    ),
  ],
}

const EVENT_DRIVEN_TEMPLATE: CanvasTemplate = {
  id: "event-driven-system",
  name: "Event-Driven System",
  description:
    "Producers publish events to a central bus that fans out to services, storage, analytics, and a dead-letter queue.",
  nodes: [
    templateNode(
      "event-driven-producer",
      "Producer",
      "pill",
      "brand",
      0,
      208
    ),
    templateNode(
      "event-driven-bus",
      "Event Bus",
      "hexagon",
      "ai",
      260,
      176
    ),
    templateNode(
      "event-driven-orders",
      "Orders Service",
      "rectangle",
      "default",
      500,
      60
    ),
    templateNode(
      "event-driven-inventory",
      "Inventory Service",
      "rectangle",
      "success",
      500,
      210
    ),
    templateNode(
      "event-driven-notifications",
      "Notifications",
      "rectangle",
      "warning",
      500,
      360
    ),
    templateNode(
      "event-driven-store",
      "Event Store",
      "cylinder",
      "ai",
      800,
      104
    ),
    templateNode(
      "event-driven-analytics",
      "Analytics",
      "cylinder",
      "brand",
      800,
      300
    ),
    templateNode(
      "event-driven-dead-letter",
      "Dead Letter",
      "circle",
      "error",
      800,
      450
    ),
  ],
  edges: [
    templateEdge("event-driven-producer", "event-driven-bus", "publish"),
    templateEdge(
      "event-driven-bus",
      "event-driven-orders",
      "OrderCreated"
    ),
    templateEdge(
      "event-driven-bus",
      "event-driven-inventory",
      "StockReserved"
    ),
    templateEdge(
      "event-driven-bus",
      "event-driven-notifications",
      "Notify"
    ),
    templateEdge("event-driven-orders", "event-driven-store", "persist"),
    templateEdge(
      "event-driven-inventory",
      "event-driven-store",
      "persist"
    ),
    templateEdge(
      "event-driven-notifications",
      "event-driven-analytics",
      "track"
    ),
    templateEdge(
      "event-driven-notifications",
      "event-driven-dead-letter",
      "retry exhausted"
    ),
  ],
}

export const CANVAS_TEMPLATES: readonly CanvasTemplate[] = [
  MICROSERVICES_TEMPLATE,
  CICD_PIPELINE_TEMPLATE,
  EVENT_DRIVEN_TEMPLATE,
]
