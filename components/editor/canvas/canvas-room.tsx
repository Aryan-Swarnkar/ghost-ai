"use client"

import {
  ClientSideSuspense,
  LiveblocksProvider,
  RoomProvider,
  useErrorListener,
} from "@liveblocks/react/suspense"
import { Loader2, Unplug } from "lucide-react"
import { useCallback, useState } from "react"

import { Button } from "@/components/ui/button"

import { Canvas } from "./canvas"
import { CanvasErrorBoundary } from "./canvas-error-boundary"

const AUTH_ENDPOINT = "/api/liveblocks-auth"

export interface CanvasRoomProps {
  projectId: string
  roomId: string
}

export function CanvasRoom({ projectId, roomId }: CanvasRoomProps) {
  const [connectionError, setConnectionError] = useState<string | null>(null)

  const authEndpoint = useCallback(async () => {
    const response = await fetch(AUTH_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId }),
    })

    if (response.status === 401 || response.status === 403) {
      return {
        error: "forbidden",
        reason: "You no longer have access to this canvas.",
      }
    }

    if (!response.ok) {
      throw new Error(`Liveblocks authentication failed (${response.status})`)
    }

    return await response.json()
  }, [projectId])

  return (
    <LiveblocksProvider authEndpoint={authEndpoint}>
      <RoomProvider
        id={roomId}
        initialPresence={{ cursor: null, thinking: false }}
      >
        <CanvasErrorBoundary fallback={<CanvasErrorFallback />}>
          {connectionError ? (
            <CanvasErrorFallback message={connectionError} />
          ) : (
            <>
              <RoomErrorWatcher onError={setConnectionError} />
              <ClientSideSuspense fallback={<CanvasLoading />}>
                <Canvas projectId={projectId} />
              </ClientSideSuspense>
            </>
          )}
        </CanvasErrorBoundary>
      </RoomProvider>
    </LiveblocksProvider>
  )
}

function RoomErrorWatcher({
  onError,
}: {
  onError: (message: string) => void
}) {
  useErrorListener((error) => {
    if (error.context.type === "ROOM_CONNECTION_ERROR") {
      onError(getConnectionErrorMessage(error.context.code))
    }
  })

  return null
}

function getConnectionErrorMessage(code: number): string {
  switch (code) {
    case -1:
      return "Liveblocks authentication failed. Reload the canvas to try again."
    case 4001:
      return "You no longer have access to this canvas."
    case 4005:
      return "This canvas is currently full. Try again later."
    case 4006:
      return "This canvas is no longer available."
    default:
      return "Lost connection to the collaborative canvas. Check your connection and reload."
  }
}

function CanvasLoading() {
  return (
    <div
      role="status"
      className="flex h-full w-full items-center justify-center bg-page"
    >
      <Loader2 className="size-5 animate-spin text-copy-muted" aria-hidden />
      <span className="sr-only">Loading canvas</span>
    </div>
  )
}

function CanvasErrorFallback({ message }: { message?: string }) {
  return (
    <div
      role="alert"
      className="flex h-full w-full flex-col items-center justify-center bg-page px-6 text-center"
    >
      <div className="flex size-12 items-center justify-center rounded-xl border border-line bg-surface text-copy-muted">
        <Unplug className="size-5" aria-hidden />
      </div>
      <p className="mt-4 text-sm font-medium text-copy">Canvas unavailable</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-copy-muted">
        {message ??
          "We couldn't connect to the collaborative canvas. Check your connection and try again."}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={() => window.location.reload()}
      >
        Reload canvas
      </Button>
    </div>
  )
}
