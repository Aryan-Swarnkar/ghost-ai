import { CanvasRoom } from "@/components/editor/canvas/canvas-room"
import type { ProjectDto } from "@/lib/projects"

export interface EditorWorkspaceProps {
  project: Pick<ProjectDto, "id" | "roomId" | "name">
}

export function EditorWorkspace({ project }: EditorWorkspaceProps) {
  return (
    <main className="flex h-svh flex-col overflow-hidden bg-page pt-14">
      <section
        aria-label={`${project.name} canvas`}
        className="relative min-h-0 flex-1 overflow-hidden"
      >
        <CanvasRoom
          key={project.roomId}
          projectId={project.id}
          roomId={project.roomId}
        />
      </section>
    </main>
  )
}
