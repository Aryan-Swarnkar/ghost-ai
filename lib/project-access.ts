import { auth } from "@clerk/nextjs/server"
import { and, eq, sql } from "drizzle-orm"

import {
  projectCollaborators,
  projects,
  type Project,
} from "@/db/schema"
import { getCurrentUserProfile } from "@/lib/current-user"
import { db, type DatabaseClient } from "@/lib/db"
import { isProjectId } from "@/lib/project-id"
import { toProjectDto, type ProjectDto } from "@/lib/projects"

export interface CurrentIdentity {
  userId: string
  email: string | null
  name: string
  avatar: string
}

export type ProjectAccessResult =
  | { ok: true; project: ProjectDto; isOwner: boolean }
  | { ok: false; reason: "not_found" | "forbidden" }

export interface CollaboratorMembership {
  id: string
  clerkUserId: string | null
}

export type ProjectMembershipResult =
  | {
      ok: true
      project: Project
      isOwner: boolean
      collaborator: CollaboratorMembership | null
    }
  | { ok: false; reason: "not_found" | "forbidden" }

export async function getCurrentIdentity(): Promise<CurrentIdentity | null> {
  const { userId } = await auth()

  if (!userId) {
    return null
  }

  const profile = await getCurrentUserProfile()

  return {
    userId,
    email: profile.email,
    name: profile.name,
    avatar: profile.avatar,
  }
}

export async function findProjectMembership(
  roomId: string,
  identity: CurrentIdentity,
  client: DatabaseClient = db
): Promise<ProjectMembershipResult> {
  if (!isProjectId(roomId)) {
    return { ok: false, reason: "not_found" }
  }

  const [project] = await client
    .select()
    .from(projects)
    .where(eq(projects.id, roomId))
    .limit(1)

  if (!project) {
    return { ok: false, reason: "not_found" }
  }

  if (project.ownerId === identity.userId) {
    return { ok: true, project, isOwner: true, collaborator: null }
  }

  const normalizedEmail = identity.email?.trim().toLowerCase() ?? ""

  if (normalizedEmail.length === 0) {
    return { ok: false, reason: "forbidden" }
  }

  const [collaborator] = await client
    .select({
      id: projectCollaborators.id,
      clerkUserId: projectCollaborators.clerkUserId,
    })
    .from(projectCollaborators)
    .where(
      and(
        eq(projectCollaborators.projectId, roomId),
        sql`lower(${projectCollaborators.email}) = ${normalizedEmail}`
      )
    )
    .limit(1)

  if (!collaborator) {
    return { ok: false, reason: "forbidden" }
  }

  return { ok: true, project, isOwner: false, collaborator }
}

export async function getProjectAccess(
  roomId: string,
  identity: CurrentIdentity
): Promise<ProjectAccessResult> {
  const membership = await findProjectMembership(roomId, identity)

  if (!membership.ok) {
    return membership
  }

  return {
    ok: true,
    project: toProjectDto(membership.project),
    isOwner: membership.isOwner,
  }
}

export async function userHasProjectAccess(
  roomId: string,
  identity: CurrentIdentity
): Promise<boolean> {
  const access = await getProjectAccess(roomId, identity)

  return access.ok
}
