"use client"

import { UserButton, useAuth } from "@clerk/nextjs"
import { useOthersMapped } from "@liveblocks/react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const MAX_VISIBLE_COLLABORATORS = 5

interface Collaborator {
  id: string
  name: string
  avatar: string
}

function areCollaboratorsEqual(a: Collaborator, b: Collaborator): boolean {
  return a.id === b.id && a.name === b.name && a.avatar === b.avatar
}

export function CanvasParticipants() {
  const { userId } = useAuth()
  const others = useOthersMapped<Collaborator>(
    (other) => ({
      id: other.id,
      name: other.info.name,
      avatar: other.info.avatar,
    }),
    areCollaboratorsEqual
  )

  const seenIds = new Set<string>()
  const collaborators: Collaborator[] = []

  for (const [, collaborator] of others) {
    if (collaborator.id === userId || seenIds.has(collaborator.id)) {
      continue
    }

    seenIds.add(collaborator.id)
    collaborators.push(collaborator)
  }

  const visibleCollaborators = collaborators.slice(0, MAX_VISIBLE_COLLABORATORS)
  const overflowCount = collaborators.length - visibleCollaborators.length

  return (
    <div
      role="group"
      aria-label="Room participants"
      className="pointer-events-none absolute top-4 right-4 z-30 flex items-center gap-2 rounded-full border border-line bg-surface/95 p-1 shadow-lg backdrop-blur"
    >
      {collaborators.length > 0 ? (
        <>
          <div
            role="img"
            aria-label={describeCollaborators(collaborators)}
            className="flex -space-x-2"
          >
            {visibleCollaborators.map((collaborator) => (
              <Avatar
                key={collaborator.id}
                className="size-8 ring-2 ring-line"
              >
                {collaborator.avatar ? (
                  <AvatarImage src={collaborator.avatar} alt="" />
                ) : null}
                <AvatarFallback className="bg-subtle text-xs font-medium text-copy-secondary">
                  {getInitials(collaborator.name)}
                </AvatarFallback>
              </Avatar>
            ))}
            {overflowCount > 0 ? (
              <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-elevated text-xs font-medium text-copy-secondary ring-2 ring-line">
                +{overflowCount}
              </span>
            ) : null}
          </div>
          <span aria-hidden className="h-5 w-px shrink-0 bg-line" />
        </>
      ) : null}
      <div className="pointer-events-auto">
        <UserButton
          appearance={{
            elements: {
              userButtonAvatarBox: {
                width: "2rem",
                height: "2rem",
                boxShadow: "0 0 0 2px var(--border-default)",
              },
            },
          }}
        />
      </div>
    </div>
  )
}

function describeCollaborators(collaborators: Collaborator[]): string {
  const names = collaborators
    .slice(0, MAX_VISIBLE_COLLABORATORS)
    .map((collaborator) => collaborator.name.trim() || "Collaborator")
    .join(", ")
  const overflowCount = collaborators.length - MAX_VISIBLE_COLLABORATORS

  if (overflowCount > 0) {
    return `${names}, and ${overflowCount} more`
  }

  return names
}

function getInitials(name: string): string {
  const source = name.trim()

  if (source.length === 0) {
    return "?"
  }

  const words = source.split(/\s+/).filter(Boolean)

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase()
  }

  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
}
