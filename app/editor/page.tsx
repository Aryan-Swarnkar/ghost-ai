import { auth } from "@clerk/nextjs/server"

import { EditorShell } from "@/components/editor/editor-shell"
import { getCurrentUserEmail } from "@/lib/current-user"
import { listProjectsForUser, listSharedProjectsForUser } from "@/lib/projects"

export default async function EditorPage() {
  const { userId } = await auth.protect()
  const email = await getCurrentUserEmail()

  const [ownedProjects, sharedProjects] = await Promise.all([
    listProjectsForUser(userId),
    email ? listSharedProjectsForUser(email, userId) : Promise.resolve([]),
  ])

  return (
    <EditorShell
      ownedProjects={ownedProjects}
      sharedProjects={sharedProjects}
    />
  )
}
