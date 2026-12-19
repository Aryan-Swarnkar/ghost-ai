import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"

import { jsonError, readJsonBody } from "@/lib/api"
import {
  createProjectForUser,
  listProjectsForUser,
  parseCreateProjectInput,
} from "@/lib/projects"

export async function GET() {
  const { userId } = await auth()

  if (!userId) {
    return jsonError(401, "Unauthorized")
  }

  try {
    const projects = await listProjectsForUser(userId)
    return Response.json({ projects })
  } catch (error) {
    console.error("Failed to list projects", error)
    return jsonError(500, "Internal server error")
  }
}

export async function POST(request: Request) {
  const { userId } = await auth()

  if (!userId) {
    return jsonError(401, "Unauthorized")
  }

  const body = await readJsonBody(request)

  if (!body.ok) {
    return jsonError(400, "Invalid JSON body")
  }

  const input = parseCreateProjectInput(body.body)

  if (!input.ok) {
    return jsonError(400, input.error)
  }

  try {
    const project = await createProjectForUser(userId, input.name, input.id)

    if (!project) {
      return jsonError(409, "Project ID already exists")
    }

    revalidatePath("/editor")
    return Response.json({ project }, { status: 201 })
  } catch (error) {
    console.error("Failed to create project", error)
    return jsonError(500, "Internal server error")
  }
}
