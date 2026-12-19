import { auth } from "@clerk/nextjs/server"
import { after } from "next/server"

import { jsonError, readJsonBody } from "@/lib/api"
import { isProjectLookupId } from "@/lib/project-id"
import { attemptProjectDeletion } from "@/lib/project-deletion"
import {
  deleteProjectForUser,
  parseRenameProjectInput,
  renameProjectForUser,
} from "@/lib/projects"

interface ProjectRouteContext {
  params: Promise<{ projectID: string }>
}

export async function PATCH(
  request: Request,
  { params }: ProjectRouteContext
) {
  const { userId } = await auth()

  if (!userId) {
    return jsonError(401, "Unauthorized")
  }

  const { projectID } = await params

  if (!isProjectLookupId(projectID)) {
    return jsonError(400, "Invalid project ID")
  }

  const body = await readJsonBody(request)

  if (!body.ok) {
    return jsonError(400, "Invalid JSON body")
  }

  const input = parseRenameProjectInput(body.body)

  if (!input.ok) {
    return jsonError(400, input.error)
  }

  try {
    const result = await renameProjectForUser(projectID, userId, input.name)

    if (!result.ok) {
      return mutationError(result.reason)
    }

    return Response.json({ project: result.project })
  } catch (error) {
    console.error("Failed to rename project", error)
    return jsonError(500, "Internal server error")
  }
}

export async function DELETE(
  _request: Request,
  { params }: ProjectRouteContext
) {
  const { userId } = await auth()

  if (!userId) {
    return jsonError(401, "Unauthorized")
  }

  const { projectID } = await params

  if (!isProjectLookupId(projectID)) {
    return jsonError(400, "Invalid project ID")
  }

  try {
    const result = await deleteProjectForUser(projectID, userId)

    if (!result.ok) {
      return mutationError(result.reason)
    }

    // The deletion is already durable. Try cleanup immediately without
    // delaying the response; the scheduled cleanup job handles failures.
    after(async () => {
      try {
        await attemptProjectDeletion(projectID)
      } catch (error) {
        console.error("Failed to start Liveblocks room cleanup", error)
      }
    })

    return Response.json({ project: result.project })
  } catch (error) {
    console.error("Failed to delete project", error)
    return jsonError(500, "Internal server error")
  }
}

function mutationError(reason: "not_found" | "forbidden"): Response {
  if (reason === "forbidden") {
    return jsonError(403, "Forbidden")
  }

  return jsonError(404, "Project not found")
}
