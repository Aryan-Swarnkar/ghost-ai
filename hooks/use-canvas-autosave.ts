"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react"

import {
  createCanvasSnapshotFromFlow,
  createEmptyCanvasSnapshot,
  getCanvasSnapshotKey,
  hasDanglingCanvasEdges,
  type CanvasSnapshot,
} from "@/lib/canvas-snapshot"
import type { CanvasEdge, CanvasNode } from "@/types/canvas"

export const CANVAS_AUTOSAVE_DEBOUNCE_MS = 1500

export type CanvasSaveStatus = "idle" | "saving" | "saved" | "error"

export interface UseCanvasAutosaveOptions {
  projectId: string
  nodes: readonly CanvasNode[]
  edges: readonly CanvasEdge[]
  baselineKey: string | null
  enabled: boolean
  debounceMs?: number
}

export interface CanvasAutosaveResult {
  status: CanvasSaveStatus
  error: string | null
  isRestoring: boolean
  saveNow: () => void
}

interface SnapshotRef {
  snapshot: CanvasSnapshot | null
  key: string | null
}

interface PendingSave {
  snapshot: CanvasSnapshot
  key: string
}

interface AutosaveInput {
  projectId: string
  snapshot: CanvasSnapshot | null
  snapshotKey: string | null
  baselineKey: string | null
  enabled: boolean
  debounceMs: number
}

interface ControllerSnapshot {
  projectId: string | null
  status: CanvasSaveStatus
  error: string | null
  restoring: boolean
}

const INVALID_CANVAS_ERROR =
  "This canvas contains invalid data and cannot be saved."
const DEFAULT_SAVE_ERROR = "We couldn't save your changes. Try again."
const NETWORK_SAVE_ERROR =
  "We couldn't reach the server to save your canvas. Check your connection and try again."
const EMPTY_CANVAS_KEY = getCanvasSnapshotKey(createEmptyCanvasSnapshot())

export function useCanvasAutosave({
  projectId,
  nodes,
  edges,
  baselineKey,
  enabled,
  debounceMs = CANVAS_AUTOSAVE_DEBOUNCE_MS,
}: UseCanvasAutosaveOptions): CanvasAutosaveResult {
  const [controller] = useState(() => createCanvasAutosaveController())

  const { snapshot, snapshotKey } = useMemo(() => {
    const nextSnapshot = createCanvasSnapshotFromFlow(nodes, edges)
    const blockedSnapshot =
      nextSnapshot === null || hasDanglingCanvasEdges(nodes, edges)
        ? null
        : nextSnapshot

    return {
      snapshot: blockedSnapshot,
      snapshotKey: blockedSnapshot ? getCanvasSnapshotKey(blockedSnapshot) : null,
    }
  }, [nodes, edges])

  const stored = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot
  )

  useEffect(() => {
    controller.setInput({
      projectId,
      snapshot,
      snapshotKey,
      baselineKey,
      enabled,
      debounceMs,
    })
  }, [
    controller,
    projectId,
    snapshot,
    snapshotKey,
    baselineKey,
    enabled,
    debounceMs,
  ])

  useEffect(() => () => controller.deactivate(), [controller])

  const saveNow = useCallback(() => {
    controller.saveNow()
  }, [controller])

  const matchesProject = stored.projectId === projectId

  return {
    status: matchesProject ? stored.status : "idle",
    error: matchesProject ? stored.error : null,
    isRestoring: matchesProject ? stored.restoring : false,
    saveNow,
  }
}

function createCanvasAutosaveController() {
  const listeners = new Set<() => void>()

  let currentProjectId: string | null = null
  let status: CanvasSaveStatus = "idle"
  let error: string | null = null
  let restoring = false
  let publicSnapshot: ControllerSnapshot = {
    projectId: null,
    status: "idle",
    error: null,
    restoring: false,
  }

  let enabled = false
  let baselineApplied = false
  let awaitingBaseline = false
  let savedKey: string | null = null
  let latest: SnapshotRef = { snapshot: null, key: null }
  let lastHandledKey: string | null | undefined = undefined
  let lastDebounceMs: number | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let inFlight = false
  let inFlightKey: string | null = null
  let pending: PendingSave | null = null
  let abortController: AbortController | null = null
  let lifecycle = 0

  function notify() {
    for (const listener of Array.from(listeners)) {
      listener()
    }
  }

  function publish() {
    if (
      publicSnapshot.projectId === currentProjectId &&
      publicSnapshot.status === status &&
      publicSnapshot.error === error &&
      publicSnapshot.restoring === restoring
    ) {
      return
    }

    publicSnapshot = { projectId: currentProjectId, status, error, restoring }
    notify()
  }

  function updateStatus(nextStatus: CanvasSaveStatus, nextError: string | null) {
    if (status === nextStatus && error === nextError) {
      return
    }

    status = nextStatus
    error = nextError
    publish()
  }

  function setRestoring(nextRestoring: boolean) {
    if (restoring === nextRestoring) {
      return
    }

    restoring = nextRestoring
    publish()
  }

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function stopRuntime() {
    clearTimer()
    lifecycle += 1

    abortController?.abort()
    abortController = null
    inFlight = false
    inFlightKey = null
    pending = null
    lastHandledKey = undefined
    lastDebounceMs = null
  }

  function switchProject(projectId: string) {
    stopRuntime()
    currentProjectId = projectId
    enabled = false
    baselineApplied = false
    awaitingBaseline = false
    savedKey = null
    status = "idle"
    error = null
    restoring = false
    publish()
  }

  function disableSession() {
    stopRuntime()
    enabled = false
    baselineApplied = false
    awaitingBaseline = false
    savedKey = null
    status = "idle"
    error = null
    restoring = false
    publish()
  }

  async function drainSaves(projectIdToSave: string, runLifecycle: number) {
    if (inFlight) {
      return
    }

    if (
      currentProjectId !== projectIdToSave ||
      !enabled ||
      lifecycle !== runLifecycle
    ) {
      return
    }

    inFlight = true

    try {
      while (
        currentProjectId === projectIdToSave &&
        enabled &&
        lifecycle === runLifecycle
      ) {
        const next = pending
        pending = null

        if (!next) {
          break
        }

        if (next.key === savedKey) {
          continue
        }

        inFlightKey = next.key
        const controller = new AbortController()
        abortController = controller

        updateStatus("saving", null)

        let response: Response

        try {
          response = await fetch(
            `/api/projects/${encodeURIComponent(projectIdToSave)}/canvas`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
              },
              body: JSON.stringify({ snapshot: next.snapshot }),
              cache: "no-store",
              signal: controller.signal,
            }
          )
        } catch {
          if (
            controller.signal.aborted ||
            currentProjectId !== projectIdToSave ||
            lifecycle !== runLifecycle
          ) {
            return
          }

          savedKey = null
          abortController = null
          inFlightKey = null
          clearTimer()
          pending = null
          updateStatus("error", NETWORK_SAVE_ERROR)
          return
        }

        if (
          controller.signal.aborted ||
          currentProjectId !== projectIdToSave ||
          lifecycle !== runLifecycle
        ) {
          return
        }

        abortController = null

        if (!response.ok) {
          inFlightKey = null
          clearTimer()
          pending = null

          // A 5xx response may follow a committed blob write, and a 409
          // conflict means the server's saved snapshot no longer matches the
          // baseline this client trusted. Clear savedKey so the next save
          // persists the current canvas instead.
          if (response.status === 409 || response.status >= 500) {
            savedKey = null
          }

          updateStatus("error", getSaveErrorMessage(response.status))
          return
        }

        savedKey = next.key
        inFlightKey = null
      }

      if (
        currentProjectId !== projectIdToSave ||
        !enabled ||
        lifecycle !== runLifecycle
      ) {
        return
      }

      const current = latest

      if (!current.snapshot || current.key === null) {
        updateStatus("error", INVALID_CANVAS_ERROR)
        return
      }

      if (current.key === savedKey) {
        pending = null
        updateStatus("saved", null)
        return
      }

      // A newer edit is waiting for its debounce timer.
      if (status === "saving") {
        updateStatus("idle", null)
      }
    } finally {
      if (lifecycle === runLifecycle && currentProjectId === projectIdToSave) {
        inFlight = false
        inFlightKey = null
        abortController = null
      }
    }
  }

  function handleSnapshot(
    projectId: string,
    snapshotKey: string | null,
    debounceMs: number
  ) {
    if (snapshotKey === null) {
      clearTimer()
      updateStatus("error", INVALID_CANVAS_ERROR)
      return
    }

    if (inFlight) {
      if (inFlightKey === snapshotKey) {
        clearTimer()
        pending = null
        return
      }
    } else if (snapshotKey === savedKey) {
      clearTimer()
      pending = null
      updateStatus(
        status === "error" || status === "saving" ? "idle" : status,
        null
      )
      return
    }

    updateStatus(status === "saved" ? "idle" : status, error)
    clearTimer()

    const runLifecycle = lifecycle

    timer = setTimeout(() => {
      timer = null

      if (
        lifecycle !== runLifecycle ||
        currentProjectId !== projectId ||
        !enabled
      ) {
        return
      }

      const current = latest

      if (!current.snapshot || current.key === null) {
        return
      }

      if (inFlight) {
        if (current.key === inFlightKey) {
          return
        }

        pending = { snapshot: current.snapshot, key: current.key }
        return
      }

      if (current.key === savedKey) {
        return
      }

      pending = { snapshot: current.snapshot, key: current.key }
      void drainSaves(projectId, runLifecycle)
    }, debounceMs)
  }

  function setInput(input: AutosaveInput) {
    const {
      projectId,
      snapshot,
      snapshotKey,
      baselineKey,
      enabled: nextEnabled,
      debounceMs,
    } = input

    if (projectId !== currentProjectId) {
      switchProject(projectId)
    }

    latest = { snapshot, key: snapshotKey }

    if (!nextEnabled) {
      disableSession()
      return
    }

    enabled = true

    if (!baselineApplied) {
      baselineApplied = true
      savedKey = baselineKey
      awaitingBaseline =
        baselineKey !== null &&
        baselineKey !== EMPTY_CANVAS_KEY &&
        snapshotKey === EMPTY_CANVAS_KEY
      setRestoring(awaitingBaseline)
    }

    if (awaitingBaseline) {
      if (snapshotKey === EMPTY_CANVAS_KEY) {
        lastHandledKey = snapshotKey
        lastDebounceMs = debounceMs
        return
      }

      awaitingBaseline = false
      setRestoring(false)
    }

    if (
      lastHandledKey === snapshotKey &&
      lastDebounceMs === debounceMs
    ) {
      return
    }

    lastHandledKey = snapshotKey
    lastDebounceMs = debounceMs
    handleSnapshot(projectId, snapshotKey, debounceMs)
  }

  function saveNow() {
    const projectId = currentProjectId

    if (projectId === null || !enabled || awaitingBaseline) {
      return
    }

    const current = latest

    if (!current.snapshot || current.key === null) {
      updateStatus("error", INVALID_CANVAS_ERROR)
      return
    }

    clearTimer()

    if (inFlight) {
      if (current.key === inFlightKey) {
        pending = null
      } else {
        pending = { snapshot: current.snapshot, key: current.key }
      }

      return
    }

    if (current.key === savedKey) {
      pending = null
      updateStatus("saved", null)
      return
    }

    pending = { snapshot: current.snapshot, key: current.key }
    void drainSaves(projectId, lifecycle)
  }

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot: () => publicSnapshot,
    setInput,
    saveNow,
    deactivate: stopRuntime,
  }
}

function getSaveErrorMessage(status: number): string {
  if (status === 401) {
    return "Your session expired. Reload the page to save your canvas."
  }

  if (status === 403) {
    return "You no longer have permission to save this canvas."
  }

  if (status === 404) {
    return "This project no longer exists."
  }

  if (status === 413) {
    return "This canvas is too large to save."
  }

  if (status === 409) {
    return "This canvas changed while saving. Try again to save your latest changes."
  }

  return DEFAULT_SAVE_ERROR
}
