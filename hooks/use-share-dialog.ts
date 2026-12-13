"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import {
  createShareDialogState,
  shareDialogReducer,
  type ShareDialogAction,
  type ShareListStatus,
} from "@/hooks/share-dialog-state"
import type { CollaboratorDto } from "@/lib/collaborators"

const COPIED_FEEDBACK_MS = 2000

export interface ShareDialogListState {
  status: ShareListStatus
  items: CollaboratorDto[]
  error: string | null
}

export interface ShareDialogState {
  isOpen: boolean
  list: ShareDialogListState
  email: string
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
  const [state, setState] = useState(createShareDialogState)
  const loadController = useRef<AbortController | null>(null)
  const requestCounter = useRef(0)
  const loadSequence = useRef(0)
  const isOpenRef = useRef(false)
  const isMountedRef = useRef(true)

  const update = useCallback((action: ShareDialogAction) => {
    setState((current) => shareDialogReducer(current, action))
  }, [])

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
      loadController.current?.abort()
      loadController.current = null
    }
  }, [])

  useEffect(() => {
    if (!state.copied) {
      return
    }

    const feedbackEpoch = state.feedbackEpoch
    const timer = setTimeout(() => {
      update({ type: "copied-expired", feedbackEpoch })
    }, COPIED_FEEDBACK_MS)

    return () => {
      clearTimeout(timer)
    }
  }, [state.copied, state.copyToken, state.feedbackEpoch, update])

  function startLoad() {
    if (!projectId) {
      return
    }

    loadController.current?.abort()
    const controller = new AbortController()
    loadController.current = controller
    const requestId = requestCounter.current + 1
    requestCounter.current = requestId
    loadSequence.current += 1

    update({ type: "load-start", requestId })

    fetch(`/api/projects/${projectId}/collaborators`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(await requestError(response))
        }

        const data: unknown = await response.json()
        const items = parseCollaboratorsResponse(data)

        if (!controller.signal.aborted) {
          update({ type: "load-success", requestId, items })
        }
      })
      .catch((loadFailure: unknown) => {
        if (controller.signal.aborted) {
          return
        }

        update({
          type: "load-failure",
          requestId,
          error:
            loadFailure instanceof Error
              ? loadFailure.message
              : "Could not load collaborators.",
        })
      })
      .finally(() => {
        if (loadController.current === controller) {
          loadController.current = null
        }
      })
  }

  function openDialog() {
    isOpenRef.current = true
    update({ type: "open" })
    startLoad()
  }

  function closeDialog() {
    isOpenRef.current = false
    loadController.current?.abort()
    loadController.current = null
    update({ type: "close" })
  }

  function handleOpenChange(open: boolean) {
    if (open) {
      openDialog()
      return
    }

    closeDialog()
  }

  function updateEmail(value: string) {
    update({ type: "set-email", email: value })
  }

  async function invite() {
    if (!projectId || state.isInviting || state.list.status === "loading") {
      return
    }

    const trimmedEmail = state.email.trim()

    if (trimmedEmail.length === 0) {
      update({ type: "set-error", error: "Enter an email address." })
      return
    }

    const feedbackEpoch = state.feedbackEpoch
    const startedWithReadyList = state.list.status === "ready"
    const startSequence = loadSequence.current

    update({ type: "invite-start" })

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

      update({
        type: "invite-success",
        feedbackEpoch,
        collaborator,
      })

      if (
        isMountedRef.current &&
        isOpenRef.current &&
        (!startedWithReadyList || loadSequence.current !== startSequence)
      ) {
        startLoad()
      }
    } catch (inviteError) {
      update({
        type: "invite-failure",
        feedbackEpoch,
        error:
          inviteError instanceof Error
            ? inviteError.message
            : "Could not invite this collaborator.",
      })
    }
  }

  async function remove(collaboratorId: string) {
    if (!projectId || state.removingId !== null) {
      return
    }

    const feedbackEpoch = state.feedbackEpoch
    const startSequence = loadSequence.current

    update({ type: "remove-start", collaboratorId })

    try {
      const response = await fetch(
        `/api/projects/${projectId}/collaborators/${collaboratorId}`,
        { method: "DELETE" }
      )

      if (!response.ok) {
        throw new Error(await requestError(response))
      }

      update({
        type: "remove-success",
        feedbackEpoch,
        collaboratorId,
      })

      if (
        isMountedRef.current &&
        isOpenRef.current &&
        loadSequence.current !== startSequence
      ) {
        startLoad()
      }
    } catch (removeError) {
      update({
        type: "remove-failure",
        feedbackEpoch,
        error:
          removeError instanceof Error
            ? removeError.message
            : "Could not remove this collaborator.",
      })
    }
  }

  async function copyLink() {
    if (!projectId) {
      return
    }

    const feedbackEpoch = state.feedbackEpoch
    update({ type: "clear-error" })

    try {
      const url = new URL(
        `/editor/${projectId}`,
        window.location.origin
      ).toString()
      await navigator.clipboard.writeText(url)

      update({ type: "copy-success", feedbackEpoch })
    } catch {
      update({
        type: "copy-failure",
        feedbackEpoch,
        error: "Could not copy the project link.",
      })
    }
  }

  function retryLoad() {
    startLoad()
  }

  return {
    isOpen: state.isOpen,
    list: {
      status: state.list.status,
      items: state.list.items,
      error: state.list.error,
    },
    email: state.email,
    isInviting: state.isInviting,
    removingId: state.removingId,
    copied: state.copied,
    error: state.error,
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
