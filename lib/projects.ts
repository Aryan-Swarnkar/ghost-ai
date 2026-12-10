import { and, desc, eq, ne, sql } from "drizzle-orm"

import { projectCollaborators, projects, type Project } from "@/db/schema"
import { db } from "@/lib/db"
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
    .select({ project: projects })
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

export async function getProjectForUser(
  projectId: string,
  ownerId: string,
  email: string | null
): Promise<ProjectDto | null> {
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1)

  if (!project) {
    return null
  }

  if (project.ownerId === ownerId) {
    return toProjectDto(project)
  }

  const normalizedEmail = email?.trim().toLowerCase() ?? ""

  if (normalizedEmail.length === 0) {
    return null
  }

  const [collaborator] = await db
    .select({ id: projectCollaborators.id })
    .from(projectCollaborators)
    .where(
      and(
        eq(projectCollaborators.projectId, projectId),
        sql`lower(${projectCollaborators.email}) = ${normalizedEmail}`
      )
    )
    .limit(1)

  return collaborator ? toProjectDto(project) : null
}

export async function createProjectForUser(
  ownerId: string,
  name: string,
  id: string | null = null
): Promise<ProjectDto | null> {
  const [project] = await db
    .insert(projects)
    .values({ ...(id === null ? {} : { id }), ownerId, name })
    .onConflictDoNothing({ target: projects.id })
    .returning()

  return project ? toProjectDto(project) : null
}

export async function renameProjectForUser(
  projectId: string,
  ownerId: string,
  name: string
): Promise<ProjectMutationResult> {
  const access = await findProjectAccess(projectId, ownerId)

  if (!access.ok) {
    return access
  }

  const [project] = await db
    .update(projects)
    .set({ name })
    .where(eq(projects.id, projectId))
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
  const access = await findProjectAccess(projectId, ownerId)

  if (!access.ok) {
    return access
  }

  const [project] = await db
    .delete(projects)
    .where(eq(projects.id, projectId))
    .returning()

  if (!project) {
    return { ok: false, reason: "not_found" }
  }

  return { ok: true, project: toProjectDto(project) }
}

async function findProjectAccess(
  projectId: string,
  ownerId: string
): Promise<{ ok: true } | { ok: false; reason: "not_found" | "forbidden" }> {
  const [project] = await db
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
