import { timingSafeEqual } from "node:crypto"

import { jsonError } from "@/lib/api"
import { processDueProjectDeletions } from "@/lib/project-deletion"

export async function GET(request: Request) {
  return handleCleanupRequest(request)
}

export async function POST(request: Request) {
  return handleCleanupRequest(request)
}

async function handleCleanupRequest(request: Request): Promise<Response> {
  const secrets = [
    process.env.PROJECT_CLEANUP_SECRET,
    process.env.CRON_SECRET,
  ].filter((secret): secret is string => Boolean(secret))

  if (secrets.length === 0) {
    return jsonError(503, "Project cleanup is not configured")
  }

  if (!isAuthorized(request, secrets)) {
    return jsonError(401, "Unauthorized")
  }

  try {
    const processed = await processDueProjectDeletions(25)
    return Response.json({ processed })
  } catch (error) {
    console.error("Failed to process project deletions", error)
    return jsonError(500, "Internal server error")
  }
}

function isAuthorized(request: Request, secrets: string[]): boolean {
  const authorization = request.headers.get("authorization")

  if (!authorization?.startsWith("Bearer ")) {
    return false
  }

  const supplied = Buffer.from(authorization.slice("Bearer ".length))
  let authorized = false

  for (const secret of secrets) {
    const expected = Buffer.from(secret)

    if (
      supplied.length === expected.length &&
      timingSafeEqual(supplied, expected)
    ) {
      authorized = true
    }
  }

  return authorized
}
