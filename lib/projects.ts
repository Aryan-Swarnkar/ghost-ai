import { and, desc, eq, ne, sql } from "drizzle-orm"

import {
  deletedProjects,
  projectCollaborators,
  projects,
  type Project,
} from "@/db/schema"
import { db, type DatabaseClient } from "@/lib/db"
import { getLiveblocksClient } from "@/lib/liveblocks"
import { lockProject } from "@/lib/project-lock"
import { isProjectId } from "@/lib/project-id"

export { isProjectId }

export const DEFAULT_PROJECT_NAME = "Untitled Project"

export interface ProjectDto {
  id: string
  name: string
  description: string | null
  status: Project["status"]
  canvasJsonPath: string | null
  createdAt: string
  updatedAt: string
}

export type ProjectMutationResult =
  | { ok: true; project: ProjectDto }
  | { ok: false; reason: "not_found" | "forbidden" }

export type ProjectOwnershipResult =
  | { ok: true }
  | { ok: false; reason: "not_found" | "forbidden" }

export type ParsedProjectName =
  | { ok: true; name: string }
  | { ok: false; error: string }

export type ParsedCreateProjectInput =
  | { ok: true; id: string | null; name: string }
  | { ok: false; error: string }

export function toProjectDto(project: Project): ProjectDto {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    status: project.status,
    canvasJsonPath: project.canvasJsonPath,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  }
}

export function parseCreateProjectInput(
  body: unknown
): ParsedCreateProjectInput {
  if (body === undefined) {
    return { ok: true, id: null, name: DEFAULT_PROJECT_NAME }
  }

  if (!isJsonObject(body)) {
    return { ok: false, error: "Request body must be a JSON object" }
  }

  let id: string | null = null

  if (body.id !== undefined && body.id !== null) {
    if (typeof body.id !== "string" || !isProjectId(body.id)) {
      return { ok: false, error: "Invalid project ID" }
    }

    id = body.id
  }

  if (body.name === undefined || body.name === null) {
    return { ok: true, id, name: DEFAULT_PROJECT_NAME }
  }

  const parsedName = parseProjectName(body.name)

  if (!parsedName.ok) {
    return parsedName
  }

  return { ok: true, id, name: parsedName.name }
}

export function parseRenameProjectInput(body: unknown): ParsedProjectName {
  if (!isJsonObject(body) || body.name === undefined || body.name === null) {
    return { ok: false, error: "Project name is required" }
  }

  return parseProjectName(body.name)
}

export async function listProjectsForUser(
  ownerId: string
): Promise<ProjectDto[]> {
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.ownerId, ownerId))
    .orderBy(desc(projects.createdAt))

  return rows.map(toProjectDto)
}

export async function listSharedProjectsForUser(
  email: string,
  ownerId: string
): Promise<ProjectDto[]> {
  const normalizedEmail = email.trim().toLowerCase()

  if (normalizedEmail.length === 0) {
    return []
  }

  const rows = await db
    .selectDistinct({ project: projects })
    .from(projectCollaborators)
    .innerJoin(projects, eq(projectCollaborators.projectId, projects.id))
    .where(
      and(
        sql`lower(${projectCollaborators.email}) = ${normalizedEmail}`,
        ne(projects.ownerId, ownerId)
      )
    )
    .orderBy(desc(projects.createdAt))

  return rows.map((row) => toProjectDto(row.project))
}

export async function createProjectForUser(
  ownerId: string,
  name: string,
  id: string | null = null
): Promise<ProjectDto | null> {
  const projectId = id ?? crypto.randomUUID()

  return db.transaction(async (tx) => {
    await lockProject(tx, projectId)

    const [deleted] = await tx
      .select({ projectId: deletedProjects.projectId })
      .from(deletedProjects)
      .where(eq(deletedProjects.projectId, projectId))
      .limit(1)

    if (deleted) {
      return null
    }

    const [project] = await tx
      .insert(projects)
      .values({ id: projectId, ownerId, name })
      .onConflictDoNothing({ target: projects.id })
      .returning()

    return project ? toProjectDto(project) : null
  })
}

export async function renameProjectForUser(
  projectId: string,
  ownerId: string,
  name: string
): Promise<ProjectMutationResult> {
  const access = await findProjectOwnership(projectId, ownerId)

  if (!access.ok) {
    return access
  }

  const [project] = await db
    .update(projects)
    .set({ name })
    .where(and(eq(projects.id, projectId), eq(projects.ownerId, ownerId)))
    .returning()

  if (!project) {
    return { ok: false, reason: "not_found" }
  }

  return { ok: true, project: toProjectDto(project) }
}

export async function deleteProjectForUser(
  projectId: string,
  ownerId: string
): Promise<ProjectMutationResult> {
  return db.transaction(async (tx) => {
    await lockProject(tx, projectId)

    const access = await findProjectOwnership(projectId, ownerId, tx)

    if (!access.ok) {
      return access
    }

    // Delete the room before the database row. If this fails, the project
    // remains and the owner can retry. Deleting the row first would leave an
    // orphaned room whose ID could be claimed by another user.
    await getLiveblocksClient().deleteRoom(projectId)

    const [project] = await tx
      .delete(projects)
      .where(and(eq(projects.id, projectId), eq(projects.ownerId, ownerId)))
      .returning()

    if (!project) {
      return { ok: false, reason: "not_found" }
    }

    await tx
      .insert(deletedProjects)
      .values({ projectId })
      .onConflictDoNothing({ target: deletedProjects.projectId })

    return { ok: true, project: toProjectDto(project) }
  })
}

export async function findProjectOwnership(
  projectId: string,
  ownerId: string,
  client: DatabaseClient = db
): Promise<ProjectOwnershipResult> {
  const [project] = await client
    .select({ ownerId: projects.ownerId })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1)

  if (!project) {
    return { ok: false, reason: "not_found" }
  }

  if (project.ownerId !== ownerId) {
    return { ok: false, reason: "forbidden" }
  }

  return { ok: true }
}

function parseProjectName(value: unknown): ParsedProjectName {
  if (typeof value !== "string") {
    return { ok: false, error: "Project name must be a string" }
  }

  const name = value.trim()

  if (name.length === 0) {
    return { ok: false, error: "Project name cannot be empty" }
  }

  if (name.includes("\u0000")) {
    return { ok: false, error: "Project name cannot contain null characters" }
  }

  return { ok: true, name }
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}
