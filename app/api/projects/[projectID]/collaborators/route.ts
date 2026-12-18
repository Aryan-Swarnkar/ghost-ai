import { auth } from "@clerk/nextjs/server"

import { jsonError, readJsonBody } from "@/lib/api"
import {
  inviteCollaboratorForProject,
  listCollaboratorsForProject,
  parseInviteCollaboratorInput,
} from "@/lib/collaborators"
import { getCurrentUserEmail } from "@/lib/current-user"
import { isProjectLookupId } from "@/lib/project-id"
import { getCurrentIdentity, getProjectAccess } from "@/lib/project-access"

interface CollaboratorRouteContext {
  params: Promise<{ projectID: string }>
}

export async function GET(
  _request: Request,
  { params }: CollaboratorRouteContext
) {
  const identity = await getCurrentIdentity()

  if (!identity) {
    return jsonError(401, "Unauthorized")
  }

  const { projectID } = await params

  if (!isProjectLookupId(projectID)) {
    return jsonError(400, "Invalid project ID")
  }

  const access = await getProjectAccess(projectID, identity)

  if (!access.ok) {
    return accessError(access.reason)
  }

  try {
    const collaborators = await listCollaboratorsForProject(projectID)
    return Response.json({ collaborators })
  } catch (error) {
    console.error("Failed to list collaborators", error)
    return jsonError(500, "Internal server error")
  }
}

export async function POST(
  request: Request,
  { params }: CollaboratorRouteContext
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

  const input = parseInviteCollaboratorInput(body.body)

  if (!input.ok) {
    return jsonError(400, input.error)
  }

  try {
    const ownerEmail = await getCurrentUserEmail()
    const result = await inviteCollaboratorForProject(
      projectID,
      userId,
      input.email,
      ownerEmail
    )

    if (!result.ok) {
      return inviteError(result.reason)
    }

    return Response.json({ collaborator: result.collaborator }, { status: 201 })
  } catch (error) {
    console.error("Failed to invite collaborator", error)
    return jsonError(500, "Internal server error")
  }
}

function accessError(reason: "not_found" | "forbidden"): Response {
  if (reason === "forbidden") {
    return jsonError(403, "Forbidden")
  }

  return jsonError(404, "Project not found")
}

function inviteError(
  reason: "not_found" | "forbidden" | "already_exists" | "is_owner"
): Response {
  if (reason === "forbidden") {
    return jsonError(403, "Only the project owner can manage collaborators")
  }

  if (reason === "already_exists") {
    return jsonError(409, "This email is already a collaborator")
  }

  if (reason === "is_owner") {
    return jsonError(409, "You already have access to this project")
  }

  return jsonError(404, "Project not found")
}
