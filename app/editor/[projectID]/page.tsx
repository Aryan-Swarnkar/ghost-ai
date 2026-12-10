import { auth } from "@clerk/nextjs/server"
import { notFound } from "next/navigation"

import { EditorShell } from "@/components/editor/editor-shell"
import { getCurrentUserEmail } from "@/lib/current-user"
import {
  getProjectForUser,
  isProjectId,
  listProjectsForUser,
  listSharedProjectsForUser,
} from "@/lib/projects"

interface EditorWorkspacePageProps {
  params: Promise<{ projectID: string }>
}

export default async function EditorWorkspacePage({
  params,
}: EditorWorkspacePageProps) {
  const { userId } = await auth.protect()
  const { projectID } = await params

  if (!isProjectId(projectID)) {
    notFound()
  }

  const email = await getCurrentUserEmail()

  const [ownedProjects, sharedProjects, project] = await Promise.all([
    listProjectsForUser(userId),
    email ? listSharedProjectsForUser(email, userId) : Promise.resolve([]),
    getProjectForUser(projectID, userId, email),
  ])

  if (!project) {
    notFound()
  }

  return (
    <EditorShell
      ownedProjects={ownedProjects}
      sharedProjects={sharedProjects}
      activeProject={project}
    />
  )
}
