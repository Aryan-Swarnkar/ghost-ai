import { jsonError, readLimitedJsonBody } from "@/lib/api"
import {
  MAX_CANVAS_REQUEST_BYTES,
  MAX_CANVAS_SNAPSHOT_BYTES,
  getCanvasSnapshotByteLength,
  parseCanvasSnapshot,
} from "@/lib/canvas-snapshot"
import { loadProjectCanvas, saveProjectCanvas } from "@/lib/canvas-storage"
import { isProjectLookupId } from "@/lib/project-id"
import { getCurrentIdentity, getProjectAccess } from "@/lib/project-access"

interface CanvasRouteContext {
  params: Promise<{ projectID: string }>
}

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const

export async function GET(
  _request: Request,
  { params }: CanvasRouteContext
) {
  const identity = await getCurrentIdentity()

  if (!identity) {
    return jsonError(401, "Unauthorized")
  }

  const { projectID } = await params

  if (!isProjectLookupId(projectID)) {
    return jsonError(400, "Invalid project ID")
  }

  try {
    const access = await getProjectAccess(projectID, identity)

    if (!access.ok) {
      return accessError(access.reason)
    }

    const result = await loadProjectCanvas(projectID)

    if (!result.ok) {
      if (result.reason === "not_found") {
        return jsonError(404, "Project not found")
      }

      console.error(
        `Failed to load saved canvas for project ${projectID}: ${result.reason}`
      )
      return jsonError(500, "Failed to load saved canvas")
    }

    return Response.json(
      { snapshot: result.snapshot },
      { headers: NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error("Failed to load canvas", error)
    return jsonError(500, "Internal server error")
  }
}

export async function PUT(request: Request, { params }: CanvasRouteContext) {
  const identity = await getCurrentIdentity()

  if (!identity) {
    return jsonError(401, "Unauthorized")
  }

  const { projectID } = await params

  if (!isProjectLookupId(projectID)) {
    return jsonError(400, "Invalid project ID")
  }

  try {
    const access = await getProjectAccess(projectID, identity)

    if (!access.ok) {
      return accessError(access.reason)
    }

    const body = await readLimitedJsonBody(request, MAX_CANVAS_REQUEST_BYTES)

    if (!body.ok) {
      if (body.reason === "too_large") {
        return jsonError(413, "Canvas snapshot is too large")
      }

      return jsonError(400, "Invalid JSON body")
    }

    const snapshot = parseCanvasSnapshot(extractSnapshot(body.body))

    if (!snapshot) {
      return jsonError(400, "Invalid canvas snapshot")
    }

    if (getCanvasSnapshotByteLength(snapshot) > MAX_CANVAS_SNAPSHOT_BYTES) {
      return jsonError(413, "Canvas snapshot is too large")
    }

    const result = await saveProjectCanvas(projectID, snapshot)

    if (!result.ok) {
      if (result.reason === "not_found") {
        return jsonError(404, "Project not found")
      }

      return jsonError(409, "Canvas changed while saving. Try again.")
    }

    return Response.json(
      { canvasJsonPath: result.canvasJsonPath },
      { headers: NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error("Failed to save canvas", error)
    return jsonError(500, "Internal server error")
  }
}

function extractSnapshot(body: unknown): unknown {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return undefined
  }

  return (body as Record<string, unknown>).snapshot
}

function accessError(reason: "not_found" | "forbidden"): Response {
  if (reason === "forbidden") {
    return jsonError(403, "Forbidden")
  }

  return jsonError(404, "Project not found")
}
