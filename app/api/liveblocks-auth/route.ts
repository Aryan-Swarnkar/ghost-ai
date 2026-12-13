import { jsonError, readJsonBody } from "@/lib/api"
import { getCursorColor } from "@/lib/cursor-colors"
import { getLiveblocksClient } from "@/lib/liveblocks"
import { isProjectId } from "@/lib/project-id"
import { getCurrentIdentity, userHasProjectAccess } from "@/lib/project-access"

export async function POST(request: Request) {
  const identity = await getCurrentIdentity()

  if (!identity) {
    return jsonError(401, "Unauthorized")
  }

  const body = await readJsonBody(request)

  if (!body.ok) {
    return jsonError(400, "Invalid JSON body")
  }

  const room = parseRoom(body.body)

  if (!room) {
    return jsonError(400, "A valid room ID is required")
  }

  if (!(await userHasProjectAccess(room, identity))) {
    return jsonError(403, "Forbidden")
  }

  try {
    const liveblocks = getLiveblocksClient()

    await liveblocks.getOrCreateRoom(room, { defaultAccesses: [] })

    const session = liveblocks.prepareSession(identity.userId, {
      userInfo: {
        name: identity.name,
        avatar: identity.avatar,
        color: getCursorColor(identity.userId),
      },
    })

    session.allow(room, ["*:write"])

    const { status, body: tokenBody } = await session.authorize()
    return new Response(tokenBody, { status })
  } catch (error) {
    console.error("Failed to authorize Liveblocks session", error)
    return jsonError(500, "Internal server error")
  }
}

function parseRoom(body: unknown): string | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null
  }

  const room = (body as Record<string, unknown>).room

  return typeof room === "string" && isProjectId(room) ? room : null
}
