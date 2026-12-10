import { desc, eq } from "drizzle-orm"

import { projects, type Project } from "@/db/schema"
import { db } from "@/lib/db"

export const DEFAULT_PROJECT_NAME = "Untitled Project"

const PROJECT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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

export function isProjectId(value: string): boolean {
  return PROJECT_ID_PATTERN.test(value)
}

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

export function parseCreateProjectInput(body: unknown): ParsedProjectName {
  if (body === undefined) {
    return { ok: true, name: DEFAULT_PROJECT_NAME }
  }

  if (!isJsonObject(body)) {
    return { ok: false, error: "Request body must be a JSON object" }
  }

  if (body.name === undefined || body.name === null) {
    return { ok: true, name: DEFAULT_PROJECT_NAME }
  }

  return parseProjectName(body.name)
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

export async function createProjectForUser(
  ownerId: string,
  name: string
): Promise<ProjectDto> {
  const [project] = await db
    .insert(projects)
    .values({ ownerId, name })
    .returning()

  if (!project) {
    throw new Error("Failed to create project")
  }

  return toProjectDto(project)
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
