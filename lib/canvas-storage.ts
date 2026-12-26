import {
  BlobError,
  BlobNotFoundError,
  BlobPreconditionFailedError,
  del,
  get,
  head,
  put,
  type PutBlobResult,
} from "@vercel/blob"
import { createHash } from "node:crypto"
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
// Mirrors MAXIMUM_PATHNAME_LENGTH from @vercel/blob (not exported in its types).
const MAX_CANVAS_BLOB_PATHNAME_LENGTH = 950

export type SaveProjectCanvasResult =
  | { ok: true; canvasJsonPath: string }
  | { ok: false; reason: "not_found" | "conflict" }

export type LoadProjectCanvasResult =
  | { ok: true; snapshot: CanvasSnapshot | null }
  | { ok: false; reason: "not_found" | "blob_missing" | "blob_invalid" }

export function getCanvasBlobPathname(projectId: string): string {
  const directPathname = `Canvas/${projectId}.json`

  if (directPathname.length <= MAX_CANVAS_BLOB_PATHNAME_LENGTH) {
    return directPathname
  }

  const digest = createHash("sha256").update(projectId).digest("hex")

  return `Canvas/by-id/${digest}.json`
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

  const pathname = getCanvasBlobPathname(projectId)
  const blob = await writeCanvasBlob(pathname, serialized)

  if (!blob) {
    return { ok: false, reason: "conflict" }
  }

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

async function writeCanvasBlob(
  pathname: string,
  body: string
): Promise<PutBlobResult | null> {
  let etag: string | null = null

  try {
    const metadata = await head(pathname, {
      abortSignal: AbortSignal.timeout(BLOB_REQUEST_TIMEOUT_MS),
    })
    etag = metadata.etag
  } catch (error) {
    if (!(error instanceof BlobNotFoundError)) {
      throw error
    }
  }

  try {
    return await put(pathname, body, {
      access: BLOB_ACCESS,
      addRandomSuffix: false,
      allowOverwrite: etag !== null,
      ...(etag === null ? {} : { ifMatch: etag }),
      contentType: "application/json",
      abortSignal: AbortSignal.timeout(BLOB_REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    if (etag !== null) {
      if (error instanceof BlobPreconditionFailedError) {
        return null
      }

      throw error
    }

    if (error instanceof BlobPreconditionFailedError) {
      return null
    }

    // Creating without overwrite can race another writer. Confirm the blob now
    // exists before translating a generic SDK error into a retryable conflict.
    if (error instanceof BlobError && (await canvasBlobExists(pathname))) {
      return null
    }

    throw error
  }
}

async function canvasBlobExists(pathname: string): Promise<boolean> {
  try {
    await head(pathname, {
      abortSignal: AbortSignal.timeout(BLOB_REQUEST_TIMEOUT_MS),
    })
    return true
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      return false
    }

    throw error
  }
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
