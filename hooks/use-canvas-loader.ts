"use client"

import {
  LiveMap,
  LiveObject,
  type JsonObject,
  type LsonObject,
  type SyncConfig,
} from "@liveblocks/core"
import { useHistory, useMutation, useRoom } from "@liveblocks/react"
import { useCallback, useEffect, useRef, useState } from "react"

import {
  canvasSnapshotToFlow,
  createEmptyCanvasSnapshot,
  getCanvasSnapshotKey,
  isCanvasSnapshotEmpty,
  parseCanvasSnapshot,
  type CanvasSnapshot,
} from "@/lib/canvas-snapshot"
import type { CanvasEdge, CanvasNode } from "@/types/canvas"

const FLOW_STORAGE_KEY = "flow"
const EMPTY_CANVAS_KEY = getCanvasSnapshotKey(createEmptyCanvasSnapshot())

const NODE_SYNC_CONFIG: SyncConfig = {
  selected: false,
  dragging: false,
  measured: false,
  resizing: false,
  position: "atomic",
  sourcePosition: "atomic",
  targetPosition: "atomic",
  extent: "atomic",
  origin: "atomic",
  handles: "atomic",
}

const EDGE_SYNC_CONFIG: SyncConfig = {
  selected: false,
  markerStart: "atomic",
  markerEnd: "atomic",
  label: "atomic",
  labelBgPadding: "atomic",
}

type LiveFlow = LiveObject<{
  nodes: LiveMap<string, LiveObject<LsonObject>>
  edges: LiveMap<string, LiveObject<LsonObject>>
}>

type FlowStorage = LiveObject<{ flow: LiveFlow }>

export type CanvasLoadStatus = "loading" | "ready" | "error"

export interface CanvasLoaderResult {
  status: CanvasLoadStatus
  baselineKey: string | null
  restored: boolean
  error: string | null
  retry: () => void
}

interface CanvasLoaderState {
  projectId: string
  attempt: number
  status: CanvasLoadStatus
  baselineKey: string | null
  restored: boolean
  error: string | null
}

export interface UseCanvasLoaderOptions {
  projectId: string
  nodes: readonly CanvasNode[]
  edges: readonly CanvasEdge[]
}

export function useCanvasLoader({
  projectId,
  nodes,
  edges,
}: UseCanvasLoaderOptions): CanvasLoaderResult {
  const [attempt, setAttempt] = useState(0)
  const [storedState, setStoredState] = useState<CanvasLoaderState>(() => {
    const occupied = nodes.length > 0 || edges.length > 0

    return createLoaderState({
      projectId,
      attempt: 0,
      status: occupied ? "ready" : "loading",
    })
  })
  const nodesRef = useRef(nodes)
  const edgesRef = useRef(edges)
  const history = useHistory()
  const room = useRoom()

  useEffect(() => {
    nodesRef.current = nodes
    edgesRef.current = edges
  }, [nodes, edges])

  const seedCanvas = useMutation(
    ({ storage }, snapshot: CanvasSnapshot): "seeded" | "occupied" => {
      const root = storage as unknown as FlowStorage
      const existingFlow = root.get(FLOW_STORAGE_KEY)
      const flowElements = canvasSnapshotToFlow(snapshot)

      if (existingFlow instanceof LiveObject) {
        const flow = existingFlow as unknown as LiveFlow
        const existingNodes = flow.get("nodes")
        const existingEdges = flow.get("edges")

        if (
          !(existingNodes instanceof LiveMap) ||
          !(existingEdges instanceof LiveMap)
        ) {
          return "occupied"
        }

        if (existingNodes.size > 0 || existingEdges.size > 0) {
          return "occupied"
        }

        // Mutate the existing maps so concurrent remote additions to the same
        // LiveMap merge instead of being replaced with a new flow object.
        for (const node of flowElements.nodes) {
          if (!existingNodes.has(node.id)) {
            existingNodes.set(
              node.id,
              LiveObject.from(
                node as unknown as JsonObject,
                NODE_SYNC_CONFIG
              )
            )
          }
        }

        for (const edge of flowElements.edges) {
          if (!existingEdges.has(edge.id)) {
            existingEdges.set(
              edge.id,
              LiveObject.from(
                edge as unknown as JsonObject,
                EDGE_SYNC_CONFIG
              )
            )
          }
        }

        return "seeded"
      }

      const liveNodes = new LiveMap<string, LiveObject<LsonObject>>(
        flowElements.nodes.map((node) => [
          node.id,
          LiveObject.from(node as unknown as JsonObject, NODE_SYNC_CONFIG),
        ])
      )
      const liveEdges = new LiveMap<string, LiveObject<LsonObject>>(
        flowElements.edges.map((edge) => [
          edge.id,
          LiveObject.from(edge as unknown as JsonObject, EDGE_SYNC_CONFIG),
        ])
      )

      root.set(
        FLOW_STORAGE_KEY,
        new LiveObject({ nodes: liveNodes, edges: liveEdges })
      )

      return "seeded"
    },
    []
  )

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    function commit(next: CanvasLoaderState) {
      if (cancelled) {
        return
      }

      setStoredState((previous) =>
        loaderStatesEqual(previous, next) ? previous : next
      )
    }

    const occupied =
      nodesRef.current.length > 0 || edgesRef.current.length > 0

    if (occupied) {
      // The live room is authoritative; opening the editor must not overwrite
      // active collaboration with an older saved snapshot. Leaving the
      // baseline unknown lets autosave persist the current room state later.
      commit(
        createLoaderState({
          projectId,
          attempt,
          status: "ready",
        })
      )

      return () => {
        cancelled = true
        controller.abort()
      }
    }

    commit(createLoaderState({ projectId, attempt }))

    let roomChanged = false
    const root = room.getStorageOrNull()

    if (root === null) {
      roomChanged = true
    }

    const unsubscribe =
      root === null
        ? null
        : room.subscribe(
            root,
            () => {
              roomChanged = true
            },
            { isDeep: true }
          )

    function hasRoomElements(): boolean {
      return nodesRef.current.length > 0 || edgesRef.current.length > 0
    }

    function commitReadyWithoutRestore() {
      commit(
        createLoaderState({
          projectId,
          attempt,
          status: "ready",
        })
      )
    }

    async function loadSavedCanvas() {
      try {
        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/canvas`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            cache: "no-store",
            signal: controller.signal,
          }
        )

        if (cancelled) {
          return
        }

        if (!response.ok) {
          throw new CanvasLoadRequestError(
            getLoadErrorMessage(response.status),
            response.status
          )
        }

        let payload: unknown

        try {
          payload = await response.json()
        } catch {
          throw new Error("The saved canvas response could not be read.")
        }

        if (cancelled) {
          return
        }

        if (!isRecord(payload) || !("snapshot" in payload)) {
          throw new Error("The saved canvas response was invalid.")
        }

        const rawSnapshot = payload.snapshot

        if (rawSnapshot === null) {
          if (roomChanged || hasRoomElements()) {
            commitReadyWithoutRestore()
          } else {
            commit(
              createLoaderState({
                projectId,
                attempt,
                status: "ready",
                baselineKey: EMPTY_CANVAS_KEY,
              })
            )
          }
          return
        }

        const snapshot = parseCanvasSnapshot(rawSnapshot)

        if (!snapshot) {
          throw new Error("The saved canvas data is invalid.")
        }

        if (isCanvasSnapshotEmpty(snapshot)) {
          if (roomChanged || hasRoomElements()) {
            commitReadyWithoutRestore()
          } else {
            commit(
              createLoaderState({
                projectId,
                attempt,
                status: "ready",
                baselineKey: getCanvasSnapshotKey(snapshot),
              })
            )
          }
          return
        }

        if (cancelled) {
          return
        }

        if (roomChanged || hasRoomElements()) {
          // Another client touched the room while the snapshot was loading.
          // Keep the live room and let autosave persist it with an unknown
          // baseline instead of restoring stale saved content.
          commitReadyWithoutRestore()
          return
        }

        const seedResult = history.disable(() => seedCanvas(snapshot))

        if (cancelled) {
          return
        }

        if (seedResult === "seeded") {
          commit(
            createLoaderState({
              projectId,
              attempt,
              status: "ready",
              baselineKey: getCanvasSnapshotKey(snapshot),
              restored: true,
            })
          )
        } else {
          // Another client populated the room while the save was loading.
          // Keep their live content and let autosave persist the current room.
          commitReadyWithoutRestore()
        }
      } catch (error) {
        if (cancelled || isAbortError(error)) {
          return
        }

        const status =
          error instanceof CanvasLoadRequestError ? error.status : null
        const isAuthorizationFailure =
          status === 401 || status === 403 || status === 404

        if (!isAuthorizationFailure && (roomChanged || hasRoomElements())) {
          commitReadyWithoutRestore()
          return
        }

        commit(
          createLoaderState({
            projectId,
            attempt,
            status: "error",
            error:
              error instanceof Error
                ? error.message
                : "We couldn't load the saved canvas. Try again.",
          })
        )
      }
    }

    void loadSavedCanvas()

    return () => {
      cancelled = true
      controller.abort()
      unsubscribe?.()
    }
  }, [attempt, history, projectId, room, seedCanvas])

  const retry = useCallback(() => {
    setAttempt((value) => value + 1)
  }, [])

  const state =
    storedState.projectId === projectId && storedState.attempt === attempt
      ? storedState
      : createLoaderState({ projectId, attempt })

  return {
    status: state.status,
    baselineKey: state.baselineKey,
    restored: state.restored,
    error: state.error,
    retry,
  }
}

function createLoaderState({
  projectId,
  attempt,
  status = "loading",
  baselineKey = null,
  restored = false,
  error = null,
}: {
  projectId: string
  attempt: number
  status?: CanvasLoadStatus
  baselineKey?: string | null
  restored?: boolean
  error?: string | null
}): CanvasLoaderState {
  return { projectId, attempt, status, baselineKey, restored, error }
}

function loaderStatesEqual(
  a: CanvasLoaderState,
  b: CanvasLoaderState
): boolean {
  return (
    a.projectId === b.projectId &&
    a.attempt === b.attempt &&
    a.status === b.status &&
    a.baselineKey === b.baselineKey &&
    a.restored === b.restored &&
    a.error === b.error
  )
}

class CanvasLoadRequestError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "CanvasLoadRequestError"
    this.status = status
  }
}

function getLoadErrorMessage(status: number): string {
  if (status === 401) {
    return "Your session expired. Reload the page to sign in again."
  }

  if (status === 403 || status === 404) {
    return "You no longer have access to this canvas."
  }

  if (status >= 500) {
    return "We couldn't load the saved canvas. Try again."
  }

  return `We couldn't load the saved canvas (HTTP ${status}).`
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError"
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}
