import { redirect } from "next/navigation"

import { AccessDenied } from "@/components/editor/access/denied"
import { EditorShell } from "@/components/editor/editor-shell"
import { SIGN_IN_URL } from "@/lib/auth-routes"
import { getCurrentIdentity, getProjectAccess } from "@/lib/project-access"
import { listProjectsForUser, listSharedProjectsForUser } from "@/lib/projects"

// Clerk auth and project access gate the whole page; there is no meaningful static shell.
export const instant = false

interface EditorRoomPageProps {
  params: Promise<{ projectId: string }>
}

export default async function EditorRoomPage({ params }: EditorRoomPageProps) {
  const { projectId } = await params
  const identity = await getCurrentIdentity()

  if (!identity) {
    redirect(SIGN_IN_URL)
  }

  const access = await getProjectAccess(projectId, identity)

  if (!access.ok) {
    return <AccessDenied />
  }

  const [ownedProjects, sharedProjects] = await Promise.all([
    listProjectsForUser(identity.userId),
    identity.email
      ? listSharedProjectsForUser(identity.email, identity.userId)
      : Promise.resolve([]),
  ])

  return (
    <EditorShell
      ownedProjects={ownedProjects}
      sharedProjects={sharedProjects}
      activeProject={access.project}
      canManageSharing={access.isOwner}
    />
  )
}
