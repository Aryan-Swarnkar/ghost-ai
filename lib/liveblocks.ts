import { Liveblocks, LiveblocksError } from "@liveblocks/node"

const globalForLiveblocks = globalThis as unknown as {
  liveblocksClient: Liveblocks | undefined
}

export function getLiveblocksClient(): Liveblocks {
  if (globalForLiveblocks.liveblocksClient) {
    return globalForLiveblocks.liveblocksClient
  }

  const secret = process.env.LIVEBLOCKS_SECRET_KEY

  if (!secret) {
    throw new Error("LIVEBLOCKS_SECRET_KEY is not configured")
  }

  const client = new Liveblocks({ secret })
  globalForLiveblocks.liveblocksClient = client

  return client
}

export async function clearRoomUserAccess(
  roomId: string,
  userId: string
): Promise<boolean> {
  try {
    await getLiveblocksClient().updateRoom(roomId, {
      usersAccesses: { [userId]: null },
    })
    return true
  } catch (error) {
    // A missing room has no permissions left to clear.
    if (error instanceof LiveblocksError && error.status === 404) {
      return false
    }

    throw error
  }
}

export async function broadcastUserRemoved(
  roomId: string,
  userId: string
): Promise<void> {
  try {
    await getLiveblocksClient().broadcastEvent(roomId, {
      type: "USER_REMOVED",
      userId,
    })
  } catch (error) {
    console.error("Failed to broadcast Liveblocks user removal", error)
  }
}
