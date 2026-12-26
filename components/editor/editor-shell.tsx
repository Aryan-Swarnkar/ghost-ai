"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

import { CanvasSaveStatusProvider } from "@/components/editor/canvas/canvas-save-status"
import { AiSidebar } from "@/components/editor/ai-sidebar"
import { EditorHome } from "@/components/editor/editor-home"
import { EditorNavbar } from "@/components/editor/editor-navbar"
import { EditorWorkspace } from "@/components/editor/editor-workspace"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import { ShareDialog } from "@/components/editor/share-dialog"
import { useProjectActions } from "@/hooks/use-project-actions"
import {
  useShareDialog,
  type ShareDialogState,
} from "@/hooks/use-share-dialog"
import type { ProjectDto } from "@/lib/projects"

export interface EditorShellProps {
  ownedProjects: ProjectDto[]
  sharedProjects: ProjectDto[]
  activeProject?: ProjectDto | null
  canManageSharing?: boolean
}

interface ShareDialogHostProps {
  projectId: string | null
  projectName: string
  canManageAccess: boolean
  children: (actions: ShareDialogState) => ReactNode
}

// EditorShell keys this host by active project ID, so share state and in-flight
// responses from one project can never leak into another project's dialog.
function ShareDialogHost({
  projectId,
  projectName,
  canManageAccess,
  children,
}: ShareDialogHostProps) {
  const shareDialog = useShareDialog(projectId)

  return (
    <>
      {children(shareDialog)}
      {projectId ? (
        <ShareDialog
          actions={shareDialog}
          projectName={projectName}
          canManageAccess={canManageAccess}
        />
      ) : null}
    </>
  )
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
    <CanvasSaveStatusProvider projectId={activeProject?.id ?? null}>
      <div className="min-h-svh bg-page">
        <ShareDialogHost
          key={activeProject?.id ?? "no-active-project"}
          projectId={activeProject?.id ?? null}
          projectName={activeProject?.name ?? ""}
          canManageAccess={canManageSharing}
        >
          {(shareDialog) => (
            <EditorNavbar
              isSidebarOpen={isSidebarOpen}
              onToggleSidebar={() => setIsSidebarOpen((open) => !open)}
              projectName={activeProject?.name}
              hasActiveProject={activeProject !== null}
              isShareOpen={shareDialog.isOpen}
              onOpenShare={activeProject ? shareDialog.openDialog : undefined}
              isAiSidebarOpen={isAiSidebarOpen}
              onToggleAiSidebar={activeProject ? toggleAiSidebar : undefined}
            />
          )}
        </ShareDialogHost>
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
          </>
        ) : (
          <EditorHome onCreateProject={projectActions.openCreate} />
        )}
        <ProjectDialogs actions={projectActions} />
      </div>
    </CanvasSaveStatusProvider>
  )
}
