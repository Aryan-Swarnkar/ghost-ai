import { Boxes } from "lucide-react"

import type { ProjectDto } from "@/lib/projects"

export interface EditorWorkspaceProps {
  project: Pick<ProjectDto, "id" | "name">
}

export function EditorWorkspace({ project }: EditorWorkspaceProps) {
  return (
    <main className="flex min-h-svh flex-col bg-page pt-14">
      <section
        aria-label={`${project.name} canvas`}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-6"
      >
        <div className="flex max-w-md flex-col items-center text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-line bg-surface text-copy-faint">
            <Boxes className="size-6" aria-hidden />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-copy">
            Canvas coming soon
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-copy-muted">
            The collaborative system design canvas for{" "}
            <span className="text-copy-secondary">{project.name}</span> will
            render here.
          </p>
          <p className="mt-4 rounded-lg border border-line bg-surface px-2.5 py-1 font-mono text-[0.6875rem] text-copy-faint">
            {project.id}
          </p>
        </div>
      </section>
    </main>
  )
}
