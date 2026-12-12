"use client"

import { useEffect, useRef, useState } from "react"

import { AiSidebar } from "@/components/editor/ai-sidebar"
import { EditorHome } from "@/components/editor/editor-home"
import { EditorNavbar } from "@/components/editor/editor-navbar"
import { EditorWorkspace } from "@/components/editor/editor-workspace"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import { ShareDialog } from "@/components/editor/share-dialog"
import { useProjectActions } from "@/hooks/use-project-actions"
import { useShareDialog } from "@/hooks/use-share-dialog"
import type { ProjectDto } from "@/lib/projects"

export interface EditorShellProps {
  ownedProjects: ProjectDto[]
  sharedProjects: ProjectDto[]
  activeProject?: ProjectDto | null
  canManageSharing?: boolean
}

export function EditorShell({
  ownedProjects,
  sharedProjects,
  activeProject = null,
  canManageSharing = false,
}: EditorShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isAiSidebarOpen, setIsAiSidebarOpen] = useState(false)
  const restoreAiToggleFocus = useRef(false)
  const projectActions = useProjectActions(activeProject?.id ?? null)
  const shareDialog = useShareDialog(activeProject?.id ?? null)

  useEffect(() => {
    if (!isAiSidebarOpen && restoreAiToggleFocus.current) {
      restoreAiToggleFocus.current = false
      document.getElementById("ai-sidebar-toggle")?.focus()
    }
  }, [isAiSidebarOpen])

  function toggleAiSidebar() {
    setIsAiSidebarOpen((open) => !open)
  }

  function closeAiSidebar() {
    restoreAiToggleFocus.current = true
    setIsAiSidebarOpen(false)
  }

  return (
    <div className="min-h-svh bg-page">
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((open) => !open)}
        projectName={activeProject?.name}
        isShareOpen={shareDialog.isOpen}
        onOpenShare={activeProject ? shareDialog.openDialog : undefined}
        isAiSidebarOpen={isAiSidebarOpen}
        onToggleAiSidebar={activeProject ? toggleAiSidebar : undefined}
      />
      <ProjectSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        ownedProjects={ownedProjects}
        sharedProjects={sharedProjects}
        activeProjectId={activeProject?.id ?? null}
        onCreateProject={projectActions.openCreate}
        onRenameProject={projectActions.openRename}
        onDeleteProject={projectActions.openDelete}
      />
      {activeProject ? (
        <>
          <EditorWorkspace project={activeProject} />
          <AiSidebar isOpen={isAiSidebarOpen} onClose={closeAiSidebar} />
          <ShareDialog
            actions={shareDialog}
            projectName={activeProject.name}
            canManageAccess={canManageSharing}
          />
        </>
      ) : (
        <EditorHome onCreateProject={projectActions.openCreate} />
      )}
      <ProjectDialogs actions={projectActions} />
    </div>
  )
}
