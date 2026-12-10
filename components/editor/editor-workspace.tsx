import type { ProjectDto } from "@/lib/projects"

export interface EditorWorkspaceProps {
  project: Pick<ProjectDto, "id" | "name">
}

export function EditorWorkspace({ project }: EditorWorkspaceProps) {
  return (
    <main className="flex min-h-svh items-center justify-center px-6 pt-14">
      <div className="flex max-w-lg flex-col items-center text-center">
        <p className="font-mono text-xs text-copy-faint">{project.id}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-copy">
          {project.name}
        </h1>
      </div>
    </main>
  )
}
