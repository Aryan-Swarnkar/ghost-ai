"use client"

import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"

export interface EditorHomeProps {
  onCreateProject: () => void
}

export function EditorHome({ onCreateProject }: EditorHomeProps) {
  return (
    <main className="flex min-h-svh items-center justify-center px-6 pt-14">
      <div className="flex max-w-lg flex-col items-center text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-copy">
          Create a project or open an existing one
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-copy-muted">
          Start a new architecture workspace, or choose a project from the
          sidebar.
        </p>
        <Button type="button" size="lg" className="mt-6" onClick={onCreateProject}>
          <Plus />
          New Project
        </Button>
      </div>
    </main>
  )
}
