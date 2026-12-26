import { BlobNotFoundError, del, get, put } from "@vercel/blob"
import { eq } from "drizzle-orm"

import { projects } from "@/db/schema"
import {
  MAX_CANVAS_SNAPSHOT_BYTES,
  parseCanvasSnapshot,
  serializeCanvasSnapshot,
  type CanvasSnapshot,
} from "@/lib/canvas-snapshot"
import { db } from "@/lib/db"

const BLOB_ACCESS = "private" as const
const BLOB_REQUEST_TIMEOUT_MS = 20_000

export type SaveProjectCanvasResult =
  | { ok: true; canvasJsonPath: string }
  | { ok: false; reason: "not_found" }

export type LoadProjectCanvasResult =
  | { ok: true; snapshot: CanvasSnapshot | null }
  | { ok: false; reason: "not_found" | "blob_missing" | "blob_invalid" }

export function getCanvasBlobPathname(projectId: string): string {
  return `Canvas/${projectId}.json`
}

export async function saveProjectCanvas(
  projectId: string,
  snapshot: CanvasSnapshot
): Promise<SaveProjectCanvasResult> {
  const serialized = serializeCanvasSnapshot(snapshot)
  const byteLength = new TextEncoder().encode(serialized).byteLength

  if (byteLength > MAX_CANVAS_SNAPSHOT_BYTES) {
    throw new Error("Canvas snapshot exceeds the maximum stored size")
  }

  const blob = await put(getCanvasBlobPathname(projectId), serialized, {
    access: BLOB_ACCESS,
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    abortSignal: AbortSignal.timeout(BLOB_REQUEST_TIMEOUT_MS),
  })

  const [updated] = await db
    .update(projects)
    .set({ canvasJsonPath: blob.url })
    .where(eq(projects.id, projectId))
    .returning({ id: projects.id })

  if (!updated) {
    // The project was deleted while the upload was in flight. Nothing points
    // at this blob, so remove it now; the deletion cleanup job also retries.
    try {
      await deleteCanvasBlobByTarget(blob.url)
    } catch (error) {
      console.error("Failed to remove orphaned canvas blob", error)
    }

    return { ok: false, reason: "not_found" }
  }

  return { ok: true, canvasJsonPath: blob.url }
}

export async function loadProjectCanvas(
  projectId: string
): Promise<LoadProjectCanvasResult> {
  const [project] = await db
    .select({ canvasJsonPath: projects.canvasJsonPath })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1)

  if (!project) {
    return { ok: false, reason: "not_found" }
  }

  if (!project.canvasJsonPath) {
    return { ok: true, snapshot: null }
  }

  const result = await get(project.canvasJsonPath, {
    access: BLOB_ACCESS,
    useCache: false,
    abortSignal: AbortSignal.timeout(BLOB_REQUEST_TIMEOUT_MS),
  })

  if (!result) {
    return { ok: false, reason: "blob_missing" }
  }

  if (result.statusCode !== 200) {
    return { ok: false, reason: "blob_invalid" }
  }

  if (result.blob.size > MAX_CANVAS_SNAPSHOT_BYTES) {
    return { ok: false, reason: "blob_invalid" }
  }

  const text = await new Response(result.stream).text()

  if (new TextEncoder().encode(text).byteLength > MAX_CANVAS_SNAPSHOT_BYTES) {
    return { ok: false, reason: "blob_invalid" }
  }

  let parsed: unknown

  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    return { ok: false, reason: "blob_invalid" }
  }

  const snapshot = parseCanvasSnapshot(parsed)

  if (!snapshot) {
    return { ok: false, reason: "blob_invalid" }
  }

  return { ok: true, snapshot }
}

export async function deleteProjectCanvasBlob(
  projectId: string
): Promise<void> {
  await deleteCanvasBlobByTarget(getCanvasBlobPathname(projectId))
}

async function deleteCanvasBlobByTarget(target: string): Promise<void> {
  try {
    await del(target, {
      abortSignal: AbortSignal.timeout(BLOB_REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    // Deleting a missing blob is already the desired end state.
    if (error instanceof BlobNotFoundError) {
      return
    }

    throw error
  }
}
