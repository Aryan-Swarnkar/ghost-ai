import { LiveblocksError } from "@liveblocks/node"
import {
  and,
  asc,
  eq,
  inArray,
  isNull,
  lte,
  sql,
} from "drizzle-orm"

import { deletedProjects, type DeletedProject } from "@/db/schema"
import { deleteProjectCanvasBlob } from "@/lib/canvas-storage"
import { db } from "@/lib/db"
import { getLiveblocksClient } from "@/lib/liveblocks"

const CLEANUP_LEASE_MS = 5 * 60 * 1000
const LATE_CLEANUP_DELAY_MS = 65 * 60 * 1000
const LIVEBLOCKS_REQUEST_TIMEOUT_MS = 10 * 1000
const RETRY_BASE_MS = 5 * 60 * 1000
const RETRY_MAX_MS = 6 * 60 * 60 * 1000

type DeletionJob = Pick<
  DeletedProject,
  | "projectId"
  | "roomId"
  | "firstCleanupAt"
  | "cleanupAttempts"
  | "cleanupCompletedAt"
> & {
  // The cleanupAttempts value written by this claim. Writes from a worker whose
  // lease expired are rejected once a newer claim has incremented the version.
  claimVersion: number
}

export async function attemptProjectDeletion(
  projectId: string
): Promise<void> {
  const [job] = await claimDeletionJobs(projectId, 1)

  if (!job) {
    return
  }

  await executeDeletionJob(job)
}

export async function processDueProjectDeletions(
  limit = 20
): Promise<number> {
  const jobs = await claimDeletionJobs(null, limit)

  for (const job of jobs) {
    await executeDeletionJob(job)
  }

  return jobs.length
}

async function claimDeletionJobs(
  projectId: string | null,
  limit: number
): Promise<DeletionJob[]> {
  return db.transaction(async (tx) => {
    const conditions = [
      isNull(deletedProjects.cleanupCompletedAt),
      lte(deletedProjects.nextCleanupAt, new Date()),
    ]

    if (projectId) {
      conditions.push(eq(deletedProjects.projectId, projectId))
    }

    const jobs = await tx
      .select({
        projectId: deletedProjects.projectId,
        roomId: deletedProjects.roomId,
        firstCleanupAt: deletedProjects.firstCleanupAt,
        cleanupAttempts: deletedProjects.cleanupAttempts,
        cleanupCompletedAt: deletedProjects.cleanupCompletedAt,
      })
      .from(deletedProjects)
      .where(and(...conditions))
      .orderBy(asc(deletedProjects.nextCleanupAt))
      .limit(limit)
      .for("update", { skipLocked: true })

    if (jobs.length === 0) {
      return []
    }

    const now = new Date()

    await tx
      .update(deletedProjects)
      .set({
        nextCleanupAt: new Date(now.getTime() + CLEANUP_LEASE_MS),
        cleanupAttempts: sql`${deletedProjects.cleanupAttempts} + 1`,
        lastCleanupAttemptAt: now,
      })
      .where(
        inArray(
          deletedProjects.projectId,
          jobs.map((job) => job.projectId)
        )
      )

    return jobs.map((job) => ({
      ...job,
      claimVersion: job.cleanupAttempts + 1,
    }))
  })
}

async function executeDeletionJob(job: DeletionJob): Promise<void> {
  try {
    await Promise.all([
      deleteRoomIfPresent(job.roomId),
      deleteProjectCanvasBlob(job.projectId),
    ])

    const now = new Date()

    if (!job.firstCleanupAt) {
      await db
        .update(deletedProjects)
        .set({
          firstCleanupAt: now,
          // An access token issued immediately before deletion can remain valid
          // for one hour. Delete again after that window in case it recreated
          // the room, then mark the job complete.
          nextCleanupAt: new Date(now.getTime() + LATE_CLEANUP_DELAY_MS),
          lastCleanupError: null,
        })
        .where(
          and(
            eq(deletedProjects.projectId, job.projectId),
            eq(deletedProjects.cleanupAttempts, job.claimVersion),
            isNull(deletedProjects.cleanupCompletedAt)
          )
        )
      return
    }

    const earliestCompletionAt = new Date(
      job.firstCleanupAt.getTime() + LATE_CLEANUP_DELAY_MS
    )

    if (now.getTime() < earliestCompletionAt.getTime()) {
      await db
        .update(deletedProjects)
        .set({
          nextCleanupAt: earliestCompletionAt,
          lastCleanupError: null,
        })
        .where(
          and(
            eq(deletedProjects.projectId, job.projectId),
            eq(deletedProjects.cleanupAttempts, job.claimVersion),
            isNull(deletedProjects.cleanupCompletedAt)
          )
        )
      return
    }

    await db
      .update(deletedProjects)
      .set({
        cleanupCompletedAt: now,
        nextCleanupAt: now,
        lastCleanupError: null,
      })
      .where(
        and(
          eq(deletedProjects.projectId, job.projectId),
          eq(deletedProjects.cleanupAttempts, job.claimVersion),
          isNull(deletedProjects.cleanupCompletedAt)
        )
      )
  } catch (error) {
    const retryDelay = Math.min(
      RETRY_BASE_MS * 2 ** Math.min(job.cleanupAttempts, 10),
      RETRY_MAX_MS
    )

    await db
      .update(deletedProjects)
      .set({
        nextCleanupAt: new Date(Date.now() + retryDelay),
        lastCleanupError: errorMessage(error).slice(0, 2000),
      })
      .where(
        and(
          eq(deletedProjects.projectId, job.projectId),
          eq(deletedProjects.cleanupAttempts, job.claimVersion),
          isNull(deletedProjects.cleanupCompletedAt)
        )
      )

    console.error(
      `Failed to clean up resources for project ${job.projectId}`,
      error
    )
  }
}

async function deleteRoomIfPresent(roomId: string): Promise<void> {
  try {
    await getLiveblocksClient().deleteRoom(roomId, {
      signal: AbortSignal.timeout(LIVEBLOCKS_REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    // The REST API treats deleting a missing room as a no-op, but the installed
    // Node SDK throws on non-2xx responses. Both outcomes mean cleanup is done.
    if (error instanceof LiveblocksError && error.status === 404) {
      return
    }

    throw error
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
