import { auth } from "@clerk/nextjs/server"

import { jsonError } from "@/lib/api"
import {
  isCollaboratorId,
  removeCollaboratorForProject,
} from "@/lib/collaborators"
import { isProjectLookupId } from "@/lib/project-id"

interface CollaboratorRouteContext {
  params: Promise<{ projectID: string; collaboratorId: string }>
}

export async function DELETE(
  _request: Request,
  { params }: CollaboratorRouteContext
) {
  const { userId } = await auth()

  if (!userId) {
    return jsonError(401, "Unauthorized")
  }

  const { projectID, collaboratorId } = await params

  if (!isProjectLookupId(projectID)) {
    return jsonError(400, "Invalid project ID")
  }

  if (!isCollaboratorId(collaboratorId)) {
    return jsonError(400, "Invalid collaborator ID")
  }

  try {
    const result = await removeCollaboratorForProject(
      projectID,
      userId,
      collaboratorId
    )

    if (!result.ok) {
      return mutationError(result.reason)
    }

    if (!result.collaborator) {
      return new Response(null, { status: 204 })
    }

    return Response.json({ collaborator: result.collaborator })
  } catch (error) {
    console.error("Failed to remove collaborator", error)
    return jsonError(500, "Internal server error")
  }
}

function mutationError(
  reason: "not_found" | "forbidden" | "already_exists" | "is_owner"
): Response {
  if (reason === "forbidden") {
    return jsonError(403, "Only the project owner can manage collaborators")
  }

  return jsonError(404, "Project or collaborator not found")
}
