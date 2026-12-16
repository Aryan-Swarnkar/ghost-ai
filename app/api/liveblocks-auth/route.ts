import type { RoomPermissions } from "@liveblocks/node"
import { eq } from "drizzle-orm"

import { projectCollaborators } from "@/db/schema"
import { jsonError, readJsonBody } from "@/lib/api"
import { getCursorColor } from "@/lib/cursor-colors"
import { db } from "@/lib/db"
import { broadcastUserRemoved, getLiveblocksClient } from "@/lib/liveblocks"
import { lockProject } from "@/lib/project-lock"
import { isProjectId } from "@/lib/project-id"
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

  const room = parseRoom(body.body)

  if (!room) {
    return jsonError(400, "A valid room ID is required")
  }

  try {
    const authorization = await db.transaction(async (tx) => {
      await lockProject(tx, room)

      const membership = await findProjectMembership(room, identity, tx)

      if (!membership.ok) {
        return { allowed: false as const, revokedUserId: null }
      }

      const collaborator = membership.collaborator
      let revokedUserId: string | null = null

      if (collaborator && collaborator.clerkUserId !== identity.userId) {
        if (collaborator.clerkUserId) {
          revokedUserId = collaborator.clerkUserId
        }

        await tx
          .update(projectCollaborators)
          .set({ clerkUserId: identity.userId })
          .where(eq(projectCollaborators.id, collaborator.id))
      }

      const usersAccesses: Record<string, RoomPermissions | null> = {
        [identity.userId]: ["*:write"],
      }

      if (revokedUserId) {
        usersAccesses[revokedUserId] = null
      }

      await getLiveblocksClient().upsertRoom(room, {
        update: {
          defaultAccesses: [],
          usersAccesses,
        },
        create: {
          defaultAccesses: [],
        },
      })

      return { allowed: true as const, revokedUserId }
    })

    if (!authorization.allowed) {
      return jsonError(403, "Forbidden")
    }

    if (authorization.revokedUserId) {
      await broadcastUserRemoved(room, authorization.revokedUserId)
    }

    const { status, body: tokenBody } = await getLiveblocksClient().identifyUser(
      identity.userId,
      {
        userInfo: {
          name: identity.name,
          avatar: identity.avatar,
          color: getCursorColor(identity.userId),
        },
      }
    )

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
