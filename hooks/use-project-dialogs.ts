"use client"

import { useState } from "react"

import type { MockProject } from "@/lib/mock-projects"
import { slugify } from "@/lib/slug"

export type ProjectDialogKind = "create" | "rename" | "delete"

interface ActiveDialog {
  kind: ProjectDialogKind
  project: MockProject | null
}

export interface ProjectDialogsState {
  activeDialog: ProjectDialogKind | null
  activeProject: MockProject | null
  name: string
  slug: string
  isLoading: boolean
  canSubmit: boolean
  openCreate: () => void
  openRename: (project: MockProject) => void
  openDelete: (project: MockProject) => void
  closeDialog: () => void
  handleOpenChange: (open: boolean) => void
  setName: (name: string) => void
  submit: () => void
}

export function useProjectDialogs(): ProjectDialogsState {
  const [activeDialog, setActiveDialog] = useState<ActiveDialog | null>(null)
  const [name, setName] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const slug = slugify(name)
  const canSubmit =
    activeDialog !== null &&
    (activeDialog.kind === "delete" || slug.length > 0)

  function openCreate() {
    setName("")
    setIsLoading(false)
    setActiveDialog({ kind: "create", project: null })
  }

  function openRename(project: MockProject) {
    setName(project.name)
    setIsLoading(false)
    setActiveDialog({ kind: "rename", project })
  }

  function openDelete(project: MockProject) {
    setName("")
    setIsLoading(false)
    setActiveDialog({ kind: "delete", project })
  }

  function closeDialog() {
    if (isLoading) {
      return
    }

    setActiveDialog(null)
    setName("")
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      closeDialog()
    }
  }

  function submit() {
    if (!activeDialog || !canSubmit || isLoading) {
      return
    }

    setIsLoading(true)

    // No API calls or persistence in this feature. The loading state exists so
    // project mutations can be wired behind the same submit contract later.
    setIsLoading(false)
    setActiveDialog(null)
    setName("")
  }

  return {
    activeDialog: activeDialog?.kind ?? null,
    activeProject: activeDialog?.project ?? null,
    name,
    slug,
    isLoading,
    canSubmit,
    openCreate,
    openRename,
    openDelete,
    closeDialog,
    handleOpenChange,
    setName,
    submit,
  }
}
