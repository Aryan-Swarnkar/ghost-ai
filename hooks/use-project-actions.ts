"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import {
  buildProjectId,
  createProjectIdSuffix,
  isNewProjectId,
} from "@/lib/project-id"

export type ProjectDialogKind = "create" | "rename" | "delete"

export interface ProjectTarget {
  id: string
  name: string
}

interface ActiveDialog {
  kind: ProjectDialogKind
  project: ProjectTarget | null
}

export interface ProjectActionsState {
  activeDialog: ProjectDialogKind | null
  activeProject: ProjectTarget | null
  name: string
  projectId: string
  isLoading: boolean
  error: string | null
  canSubmit: boolean
  openCreate: () => void
  openRename: (project: ProjectTarget) => void
  openDelete: (project: ProjectTarget) => void
  closeDialog: () => void
  handleOpenChange: (open: boolean) => void
  setName: (name: string) => void
  submit: () => Promise<void>
}

function getErrorMessage(data: unknown): string | null {
  if (typeof data !== "object" || data === null || !("error" in data)) {
    return null
  }

  return typeof data.error === "string" ? data.error : null
}

function createdProjectId(data: unknown): string | null {
  if (typeof data !== "object" || data === null || !("project" in data)) {
    return null
  }

  const project = data.project

  if (
    typeof project !== "object" ||
    project === null ||
    !("id" in project) ||
    typeof project.id !== "string"
  ) {
    return null
  }

  return project.id
}

async function requestError(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json()
    return getErrorMessage(data) ?? "Something went wrong. Please try again."
  } catch {
    return "Something went wrong. Please try again."
  }
}

export function useProjectActions(
  activeProjectId: string | null = null
): ProjectActionsState {
  const router = useRouter()
  const [activeDialog, setActiveDialog] = useState<ActiveDialog | null>(null)
  const [name, setName] = useState("")
  const [projectIdSuffix, setProjectIdSuffix] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const projectId = projectIdSuffix
    ? buildProjectId(name, projectIdSuffix)
    : ""
  const canSubmit =
    activeDialog !== null &&
    (activeDialog.kind === "delete" ||
      (activeDialog.kind === "create" && isNewProjectId(projectId)) ||
      (activeDialog.kind === "rename" && name.trim().length > 0))

  function reset() {
    setActiveDialog(null)
    setName("")
    setProjectIdSuffix("")
    setIsLoading(false)
    setError(null)
  }

  function openCreate() {
    setName("")
    setProjectIdSuffix(createProjectIdSuffix())
    setIsLoading(false)
    setError(null)
    setActiveDialog({ kind: "create", project: null })
  }

  function openRename(project: ProjectTarget) {
    setName(project.name)
    setProjectIdSuffix("")
    setIsLoading(false)
    setError(null)
    setActiveDialog({ kind: "rename", project })
  }

  function openDelete(project: ProjectTarget) {
    setName("")
    setProjectIdSuffix("")
    setIsLoading(false)
    setError(null)
    setActiveDialog({ kind: "delete", project })
  }

  function closeDialog() {
    if (isLoading) {
      return
    }

    reset()
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      closeDialog()
    }
  }

  function updateName(value: string) {
    setName(value)
    setError(null)
  }

  async function submit() {
    if (!activeDialog || !canSubmit || isLoading) {
      return
    }

    const kind = activeDialog.kind
    const target = activeDialog.project
    const trimmedName = name.trim()

    setIsLoading(true)
    setError(null)

    try {
      if (kind === "create") {
        const response = await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: projectId, name: trimmedName }),
        })

        if (!response.ok) {
          throw new Error(await requestError(response))
        }

        const data: unknown = await response.json()
        const createdId = createdProjectId(data)

        if (!createdId) {
          throw new Error("The server returned an invalid project.")
        }

        reset()
        router.refresh()
        router.push(`/editor/${createdId}`)
        return
      }

      if (!target) {
        throw new Error("No project selected.")
      }

      if (kind === "rename") {
        const response = await fetch(`/api/projects/${target.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmedName }),
        })

        if (!response.ok) {
          throw new Error(await requestError(response))
        }

        reset()
        router.refresh()
        return
      }

      const response = await fetch(`/api/projects/${target.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error(await requestError(response))
      }

      reset()

      if (target.id === activeProjectId) {
        router.push("/editor")
        return
      }

      router.refresh()
    } catch (submitError) {
      setIsLoading(false)
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong. Please try again."
      )
    }
  }

  return {
    activeDialog: activeDialog?.kind ?? null,
    activeProject: activeDialog?.project ?? null,
    name,
    projectId,
    isLoading,
    error,
    canSubmit,
    openCreate,
    openRename,
    openDelete,
    closeDialog,
    handleOpenChange,
    setName: updateName,
    submit,
  }
}
