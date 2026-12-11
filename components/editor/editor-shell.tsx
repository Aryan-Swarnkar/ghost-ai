"use client"

import { useState } from "react"

import { AiSidebar } from "@/components/editor/ai-sidebar"
import { EditorHome } from "@/components/editor/editor-home"
import { EditorNavbar } from "@/components/editor/editor-navbar"
import { EditorWorkspace } from "@/components/editor/editor-workspace"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import { useProjectActions } from "@/hooks/use-project-actions"
import type { ProjectDto } from "@/lib/projects"

export interface EditorShellProps {
  ownedProjects: ProjectDto[]
  sharedProjects: ProjectDto[]
  activeProject?: ProjectDto | null
}

export function EditorShell({
  ownedProjects,
  sharedProjects,
  activeProject = null,
}: EditorShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isAiSidebarOpen, setIsAiSidebarOpen] = useState(false)
  const projectActions = useProjectActions(activeProject?.id ?? null)

  function toggleAiSidebar() {
    setIsAiSidebarOpen((open) => !open)
  }

  return (
    <div className="min-h-svh bg-page">
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((open) => !open)}
        projectName={activeProject?.name}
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
          <AiSidebar
            isOpen={isAiSidebarOpen}
            onClose={() => setIsAiSidebarOpen(false)}
          />
        </>
      ) : (
        <EditorHome onCreateProject={projectActions.openCreate} />
      )}
      <ProjectDialogs actions={projectActions} />
    </div>
  )
}
