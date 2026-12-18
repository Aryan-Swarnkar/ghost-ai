import { Liveblocks } from "@liveblocks/node"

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

export async function broadcastAccessChanged(roomId: string): Promise<void> {
  try {
    await getLiveblocksClient().broadcastEvent(roomId, {
      type: "ACCESS_CHANGED",
    })
  } catch (error) {
    // Clients still receive fresh tokens only when they request authorization.
    // The broadcast is an immediate-revalidation hint, not a security boundary.
    console.error("Failed to broadcast Liveblocks access change", error)
  }
}
