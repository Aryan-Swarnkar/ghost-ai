import { auth } from "@clerk/nextjs/server"
import { and, eq, sql } from "drizzle-orm"

import { projectCollaborators, projects } from "@/db/schema"
import { getCurrentUserProfile } from "@/lib/current-user"
import { db } from "@/lib/db"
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

export async function getProjectAccess(
  roomId: string,
  identity: CurrentIdentity
): Promise<ProjectAccessResult> {
  if (!isProjectId(roomId)) {
    return { ok: false, reason: "not_found" }
  }

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, roomId))
    .limit(1)

  if (!project) {
    return { ok: false, reason: "not_found" }
  }

  if (project.ownerId === identity.userId) {
    return { ok: true, project: toProjectDto(project), isOwner: true }
  }

  const normalizedEmail = identity.email?.trim().toLowerCase() ?? ""

  if (normalizedEmail.length === 0) {
    return { ok: false, reason: "forbidden" }
  }

  const [collaborator] = await db
    .select({ id: projectCollaborators.id })
    .from(projectCollaborators)
    .where(
      and(
        eq(projectCollaborators.projectId, roomId),
        sql`lower(${projectCollaborators.email}) = ${normalizedEmail}`
      )
    )
    .limit(1)

  return collaborator
    ? { ok: true, project: toProjectDto(project), isOwner: false }
    : { ok: false, reason: "forbidden" }
}

export async function userHasProjectAccess(
  roomId: string,
  identity: CurrentIdentity
): Promise<boolean> {
  const access = await getProjectAccess(roomId, identity)

  return access.ok
}
