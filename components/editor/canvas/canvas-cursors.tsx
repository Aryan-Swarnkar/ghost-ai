"use client"

import { useAuth } from "@clerk/nextjs"
import { useOther, useOthersConnectionIds } from "@liveblocks/react"
import { useViewport } from "@xyflow/react"

import { getCursorColor } from "@/lib/cursor-colors"

interface PresenceCursor {
  id: string
  name: string
  color: string
  cursor: { x: number; y: number } | null
}

function arePresenceCursorsEqual(a: PresenceCursor, b: PresenceCursor): boolean {
  if (a.id !== b.id || a.name !== b.name || a.color !== b.color) {
    return false
  }

  if (a.cursor === b.cursor) {
    return true
  }

  if (!a.cursor || !b.cursor) {
    return false
  }

  return a.cursor.x === b.cursor.x && a.cursor.y === b.cursor.y
}

export function CanvasCursors() {
  const { userId } = useAuth()
  const connectionIds = useOthersConnectionIds()

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      {connectionIds.map((connectionId) => (
        <CollaboratorCursor
          key={connectionId}
          connectionId={connectionId}
          currentUserId={userId}
        />
      ))}
    </div>
  )
}

interface CollaboratorCursorProps {
  connectionId: number
  currentUserId: string | null | undefined
}

function CollaboratorCursor({
  connectionId,
  currentUserId,
}: CollaboratorCursorProps) {
  const info = useOther<PresenceCursor>(
    connectionId,
    (other) => ({
      id: other.id,
      name: other.info.name,
      color: other.info.color,
      cursor: other.presence.cursor,
    }),
    arePresenceCursorsEqual
  )
  const viewport = useViewport()

  if (!info.cursor || info.id === currentUserId) {
    return null
  }

  const x = info.cursor.x * viewport.zoom + viewport.x
  const y = info.cursor.y * viewport.zoom + viewport.y
  const color = info.color || getCursorColor(info.id)
  const name = info.name?.trim() || "Collaborator"

  return (
    <div
      className="absolute top-0 left-0 flex items-start will-change-transform"
      style={{ transform: `translate(${x}px, ${y}px)` }}
    >
      <svg
        width="16"
        height="18"
        viewBox="0 0 16 18"
        fill="none"
        aria-hidden
        className="shrink-0 drop-shadow-sm"
      >
        <path
          d="M1.5 1.5L14 8.7L8.3 10.1L5.1 15.7L1.5 1.5Z"
          fill={color}
          stroke="var(--bg-base)"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="mt-3 -ml-1 max-w-40 truncate rounded-md px-1.5 py-0.5 text-[11px] leading-tight font-medium shadow-md select-none"
        style={{ backgroundColor: color, color: "var(--bg-base)" }}
      >
        {name}
      </span>
    </div>
  )
}
