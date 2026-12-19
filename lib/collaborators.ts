import { and, asc, eq, sql } from "drizzle-orm"

import { projectCollaborators, type ProjectCollaborator } from "@/db/schema"
import {
  getClerkProfilesByEmail,
  type ClerkUserProfile,
} from "@/lib/clerk-users"
import { db } from "@/lib/db"
import { broadcastAccessChanged } from "@/lib/liveblocks"
import { lockProject } from "@/lib/project-lock"
import { findProjectOwnership } from "@/lib/projects"

export const MAX_COLLABORATOR_EMAIL_LENGTH = 254

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const COLLABORATOR_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface CollaboratorDto {
  id: string
  email: string
  name: string | null
  imageUrl: string | null
  createdAt: string
}

export type ParsedInviteCollaboratorInput =
  | { ok: true; email: string }
  | { ok: false; error: string }

export type CollaboratorMutationResult =
  | { ok: true; collaborator: CollaboratorDto }
  | {
      ok: false
      reason: "not_found" | "forbidden" | "already_exists" | "is_owner"
    }

export type RemoveCollaboratorResult =
  | { ok: true; collaborator: CollaboratorDto | null }
  | { ok: false; reason: "not_found" | "forbidden" }

export function isCollaboratorId(value: string): boolean {
  return COLLABORATOR_ID_PATTERN.test(value)
}

export function parseInviteCollaboratorInput(
  body: unknown
): ParsedInviteCollaboratorInput {
  if (!isJsonObject(body) || typeof body.email !== "string") {
    return { ok: false, error: "A valid email address is required" }
  }

  const email = body.email.trim().toLowerCase()

  if (
    email.length === 0 ||
    email.length > MAX_COLLABORATOR_EMAIL_LENGTH ||
    email.includes("\u0000") ||
    !EMAIL_PATTERN.test(email)
  ) {
    return { ok: false, error: "A valid email address is required" }
  }

  return { ok: true, email }
}

export async function listCollaboratorsForProject(
  projectId: string
): Promise<CollaboratorDto[]> {
  const rows = await db
    .select()
    .from(projectCollaborators)
    .where(eq(projectCollaborators.projectId, projectId))
    .orderBy(asc(projectCollaborators.createdAt))

  const profiles = await getClerkProfilesByEmail(rows.map((row) => row.email))

  return rows.map((row) =>
    toCollaboratorDto(row, profiles.get(row.email.trim().toLowerCase()))
  )
}

export async function inviteCollaboratorForProject(
  projectId: string,
  ownerId: string,
  email: string,
  ownerEmail: string | null
): Promise<CollaboratorMutationResult> {
  const access = await findProjectOwnership(projectId, ownerId)

  if (!access.ok) {
    return access
  }

  const normalizedEmail = email.trim().toLowerCase()

  if (
    ownerEmail !== null &&
    normalizedEmail === ownerEmail.trim().toLowerCase()
  ) {
    return { ok: false, reason: "is_owner" }
  }

  const [existing] = await db
    .select({ id: projectCollaborators.id })
    .from(projectCollaborators)
    .where(
      and(
        eq(projectCollaborators.projectId, projectId),
        sql`lower(${projectCollaborators.email}) = ${normalizedEmail}`
      )
    )
    .limit(1)

  if (existing) {
    return { ok: false, reason: "already_exists" }
  }

  const [collaborator] = await db
    .insert(projectCollaborators)
    .values({ projectId, email: normalizedEmail })
    .onConflictDoNothing({
      target: [projectCollaborators.projectId, projectCollaborators.email],
    })
    .returning()

  if (!collaborator) {
    return { ok: false, reason: "already_exists" }
  }

  const profiles = await getClerkProfilesByEmail([normalizedEmail])

  return {
    ok: true,
    collaborator: toCollaboratorDto(
      collaborator,
      profiles.get(normalizedEmail)
    ),
  }
}

export async function removeCollaboratorForProject(
  projectId: string,
  ownerId: string,
  collaboratorId: string
): Promise<RemoveCollaboratorResult> {
  const removal = await db.transaction(async (tx) => {
    await lockProject(tx, projectId)

    const access = await findProjectOwnership(projectId, ownerId, tx)

    if (!access.ok) {
      return access
    }

    const [deleted] = await tx
      .delete(projectCollaborators)
      .where(
        and(
          eq(projectCollaborators.id, collaboratorId),
          eq(projectCollaborators.projectId, projectId)
        )
      )
      .returning()

    return {
      ok: true as const,
      collaborator: deleted ? toCollaboratorDto(deleted) : null,
      roomId: access.project.roomId,
    }
  })

  if (!removal.ok) {
    return removal
  }

  if (removal.collaborator) {
    await broadcastAccessChanged(removal.roomId)
  }

  return {
    ok: true,
    collaborator: removal.collaborator,
  }
}

function toCollaboratorDto(
  collaborator: ProjectCollaborator,
  profile?: ClerkUserProfile
): CollaboratorDto {
  return {
    id: collaborator.id,
    email: collaborator.email,
    name: profile?.name ?? null,
    imageUrl: profile?.imageUrl ?? null,
    createdAt: collaborator.createdAt.toISOString(),
  }
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}
