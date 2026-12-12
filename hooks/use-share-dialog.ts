"use client"

import { useEffect, useRef, useState } from "react"

import type { CollaboratorDto } from "@/lib/collaborators"

const COPIED_FEEDBACK_MS = 2000

export interface ShareDialogState {
  isOpen: boolean
  collaborators: CollaboratorDto[]
  email: string
  isLoading: boolean
  loadFailed: boolean
  isInviting: boolean
  removingId: string | null
  copied: boolean
  error: string | null
  openDialog: () => void
  closeDialog: () => void
  handleOpenChange: (open: boolean) => void
  setEmail: (email: string) => void
  invite: () => Promise<void>
  remove: (collaboratorId: string) => Promise<void>
  copyLink: () => Promise<void>
  retryLoad: () => void
}

function getErrorMessage(data: unknown): string | null {
  if (typeof data !== "object" || data === null || !("error" in data)) {
    return null
  }

  return typeof data.error === "string" ? data.error : null
}

async function requestError(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json()
    return getErrorMessage(data) ?? "Something went wrong. Please try again."
  } catch {
    return "Something went wrong. Please try again."
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseCollaborator(value: unknown): CollaboratorDto | null {
  if (!isRecord(value)) {
    return null
  }

  const { id, email, name, imageUrl, createdAt } = value

  if (
    typeof id !== "string" ||
    typeof email !== "string" ||
    typeof createdAt !== "string"
  ) {
    return null
  }

  if (name !== null && typeof name !== "string") {
    return null
  }

  if (imageUrl !== null && typeof imageUrl !== "string") {
    return null
  }

  return { id, email, name, imageUrl, createdAt }
}

function parseCollaboratorsResponse(data: unknown): CollaboratorDto[] {
  if (!isRecord(data) || !Array.isArray(data.collaborators)) {
    throw new Error("The server returned an invalid collaborator list.")
  }

  return data.collaborators
    .map(parseCollaborator)
    .filter((collaborator): collaborator is CollaboratorDto => collaborator !== null)
}

function parseCollaboratorResponse(data: unknown): CollaboratorDto {
  if (!isRecord(data)) {
    throw new Error("The server returned an invalid collaborator.")
  }

  const collaborator = parseCollaborator(data.collaborator)

  if (!collaborator) {
    throw new Error("The server returned an invalid collaborator.")
  }

  return collaborator
}

export function useShareDialog(
  projectId: string | null = null
): ShareDialogState {
  const [isOpen, setIsOpen] = useState(false)
  const [collaborators, setCollaborators] = useState<CollaboratorDto[]>([])
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [isInviting, setIsInviting] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const loadController = useRef<AbortController | null>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const previousProjectId = useRef(projectId)
  const dialogSession = useRef(0)

  useEffect(() => {
    return () => {
      loadController.current?.abort()
      if (copyTimer.current !== null) {
        clearTimeout(copyTimer.current)
      }
    }
  }, [])

  useEffect(() => {
    if (previousProjectId.current === projectId) {
      return
    }

    previousProjectId.current = projectId
    loadController.current?.abort()
    dialogSession.current += 1
    setIsOpen(false)
    setCollaborators([])
    setEmail("")
    setIsLoading(false)
    setLoadFailed(false)
    setIsInviting(false)
    setRemovingId(null)
    setCopied(false)
    setError(null)
  }, [projectId])

  async function loadCollaborators() {
    if (!projectId) {
      setCollaborators([])
      setIsLoading(false)
      setLoadFailed(false)
      return
    }

    loadController.current?.abort()
    const controller = new AbortController()
    loadController.current = controller

    setIsLoading(true)
    setLoadFailed(false)
    setError(null)

    try {
      const response = await fetch(
        `/api/projects/${projectId}/collaborators`,
        {
          cache: "no-store",
          signal: controller.signal,
        }
      )

      if (!response.ok) {
        throw new Error(await requestError(response))
      }

      const data: unknown = await response.json()
      const nextCollaborators = parseCollaboratorsResponse(data)

      if (!controller.signal.aborted) {
        setCollaborators(nextCollaborators)
        setLoadFailed(false)
      }
    } catch (loadError) {
      if (controller.signal.aborted) {
        return
      }

      setLoadFailed(true)
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load collaborators."
      )
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }

  function resetCopyFeedback() {
    if (copyTimer.current !== null) {
      clearTimeout(copyTimer.current)
      copyTimer.current = null
    }

    setCopied(false)
  }

  function openDialog() {
    dialogSession.current += 1
    resetCopyFeedback()
    setCollaborators([])
    setEmail("")
    setIsLoading(true)
    setLoadFailed(false)
    setIsInviting(false)
    setRemovingId(null)
    setError(null)
    setIsOpen(true)
    void loadCollaborators()
  }

  function closeDialog() {
    dialogSession.current += 1
    loadController.current?.abort()
    resetCopyFeedback()
    setIsOpen(false)
    setCollaborators([])
    setEmail("")
    setIsLoading(false)
    setLoadFailed(false)
    setIsInviting(false)
    setRemovingId(null)
    setError(null)
  }

  function handleOpenChange(open: boolean) {
    if (open) {
      openDialog()
      return
    }

    closeDialog()
  }

  function updateEmail(value: string) {
    setEmail(value)
    setError(null)
  }

  async function invite() {
    if (!projectId || isLoading || isInviting) {
      return
    }

    const trimmedEmail = email.trim()

    if (trimmedEmail.length === 0) {
      setError("Enter an email address.")
      return
    }

    setIsInviting(true)
    setError(null)
    const session = dialogSession.current

    try {
      const response = await fetch(
        `/api/projects/${projectId}/collaborators`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: trimmedEmail }),
        }
      )

      if (!response.ok) {
        throw new Error(await requestError(response))
      }

      const data: unknown = await response.json()
      const collaborator = parseCollaboratorResponse(data)

      if (dialogSession.current !== session) {
        return
      }

      setCollaborators((current) => [...current, collaborator])
      setEmail("")
    } catch (inviteError) {
      if (dialogSession.current !== session) {
        return
      }

      setError(
        inviteError instanceof Error
          ? inviteError.message
          : "Could not invite this collaborator."
      )
    } finally {
      if (dialogSession.current === session) {
        setIsInviting(false)
      }
    }
  }

  async function remove(collaboratorId: string) {
    if (!projectId || removingId !== null) {
      return
    }

    setRemovingId(collaboratorId)
    setError(null)
    const session = dialogSession.current

    try {
      const response = await fetch(
        `/api/projects/${projectId}/collaborators/${collaboratorId}`,
        { method: "DELETE" }
      )

      if (!response.ok) {
        throw new Error(await requestError(response))
      }

      if (dialogSession.current !== session) {
        return
      }

      setCollaborators((current) =>
        current.filter((collaborator) => collaborator.id !== collaboratorId)
      )
    } catch (removeError) {
      if (dialogSession.current !== session) {
        return
      }

      setError(
        removeError instanceof Error
          ? removeError.message
          : "Could not remove this collaborator."
      )
    } finally {
      if (dialogSession.current === session) {
        setRemovingId(null)
      }
    }
  }

  async function copyLink() {
    if (!projectId) {
      return
    }

    setError(null)
    const session = dialogSession.current

    try {
      const url = new URL(
        `/editor/${projectId}`,
        window.location.origin
      ).toString()
      await navigator.clipboard.writeText(url)

      if (dialogSession.current !== session) {
        return
      }

      setCopied(true)

      if (copyTimer.current !== null) {
        clearTimeout(copyTimer.current)
      }

      copyTimer.current = setTimeout(() => {
        setCopied(false)
        copyTimer.current = null
      }, COPIED_FEEDBACK_MS)
    } catch {
      if (dialogSession.current === session) {
        setError("Could not copy the project link.")
      }
    }
  }

  function retryLoad() {
    void loadCollaborators()
  }

  return {
    isOpen,
    collaborators,
    email,
    isLoading,
    loadFailed,
    isInviting,
    removingId,
    copied,
    error,
    openDialog,
    closeDialog,
    handleOpenChange,
    setEmail: updateEmail,
    invite,
    remove,
    copyLink,
    retryLoad,
  }
}
