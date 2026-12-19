import { jsonError, readJsonBody } from "@/lib/api"
import { getCursorColor } from "@/lib/cursor-colors"
import { getLiveblocksClient } from "@/lib/liveblocks"
import { isProjectLookupId } from "@/lib/project-id"
import { findProjectMembership, getCurrentIdentity } from "@/lib/project-access"

export async function POST(request: Request) {
  const identity = await getCurrentIdentity()

  if (!identity) {
    return jsonError(401, "Unauthorized")
  }

  const body = await readJsonBody(request)

  if (!body.ok) {
    return jsonError(400, "Invalid JSON body")
  }

  const projectId = parseProjectId(body.body)

  if (!projectId) {
    return jsonError(400, "A valid project ID is required")
  }

  try {
    const membership = await findProjectMembership(projectId, identity)

    if (!membership.ok) {
      return jsonError(403, "Forbidden")
    }

    const session = getLiveblocksClient().prepareSession(identity.userId, {
      userInfo: {
        name: identity.name,
        avatar: identity.avatar,
        color: getCursorColor(identity.userId),
      },
    })

    // Access tokens embed this room and permission directly. No per-user room
    // permissions or Clerk ID bindings need to be written to Liveblocks.
    session.allow(membership.project.roomId, ["*:write"])

    const { status, body: tokenBody } = await session.authorize()
    return new Response(tokenBody, { status })
  } catch (error) {
    console.error("Failed to authorize Liveblocks session", error)
    return jsonError(500, "Internal server error")
  }
}

function parseProjectId(body: unknown): string | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null
  }

  const projectId = (body as Record<string, unknown>).projectId

  return typeof projectId === "string" && isProjectLookupId(projectId)
    ? projectId
    : null
}
