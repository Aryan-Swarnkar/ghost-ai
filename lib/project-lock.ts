import { sql } from "drizzle-orm"

import type { DatabaseTransaction } from "@/lib/db"

// Transaction-scoped advisory lock keyed by the project ID. All operations that
// change project existence or room access take this lock before reading state.
export async function lockProject(
  tx: DatabaseTransaction,
  projectId: string
): Promise<void> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${projectId}, 0))`
  )
}
