"use client"

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import type { CanvasSaveStatus } from "@/hooks/use-canvas-autosave"

export type EditorSaveStatus =
  | "loading"
  | "unavailable"
  | CanvasSaveStatus

export interface CanvasSaveStatusValue {
  status: EditorSaveStatus
  error: string | null
  canSave: boolean
  saveNow: () => void
}

export interface CanvasSaveReport {
  status: EditorSaveStatus
  error: string | null
  canSave: boolean
}

interface SaveStatusState extends CanvasSaveReport {
  projectId: string | null
}

interface CanvasSaveReporter {
  report: (projectId: string, state: CanvasSaveReport) => void
  registerSaveNow: (
    projectId: string,
    saveNow: (() => void) | null
  ) => void
}

const NOOP_SAVE = () => {}

const CanvasSaveStatusContext = createContext<CanvasSaveStatusValue>({
  status: "unavailable",
  error: null,
  canSave: false,
  saveNow: NOOP_SAVE,
})

const CanvasSaveReporterContext = createContext<CanvasSaveReporter | null>(
  null
)

export function CanvasSaveStatusProvider({
  projectId,
  children,
}: {
  projectId: string | null
  children: ReactNode
}) {
  const [state, setState] = useState<SaveStatusState>(() =>
    createInitialSaveState(projectId)
  )
  const [handlerProjectId, setHandlerProjectId] = useState<string | null>(
    null
  )
  const handlerRef = useRef<{
    projectId: string | null
    saveNow: (() => void) | null
  }>({
    projectId: null,
    saveNow: null,
  })

  const report = useCallback((reportedProjectId: string, next: CanvasSaveReport) => {
    setState((previous) => {
      if (
        previous.projectId === reportedProjectId &&
        previous.status === next.status &&
        previous.error === next.error &&
        previous.canSave === next.canSave
      ) {
        return previous
      }

      return { projectId: reportedProjectId, ...next }
    })
  }, [])

  const registerSaveNow = useCallback(
    (targetProjectId: string, saveNow: (() => void) | null) => {
      if (saveNow) {
        handlerRef.current = { projectId: targetProjectId, saveNow }
        setHandlerProjectId(targetProjectId)
        return
      }

      if (handlerRef.current.projectId === targetProjectId) {
        handlerRef.current = { projectId: null, saveNow: null }
        setHandlerProjectId((current) =>
          current === targetProjectId ? null : current
        )
      }
    },
    []
  )

  const saveNow = useCallback(() => {
    const handler = handlerRef.current

    if (handler.projectId === projectId && handler.saveNow) {
      handler.saveNow()
    }
  }, [projectId])

  const handlerReady =
    projectId !== null && handlerProjectId === projectId
  const activeState =
    state.projectId === projectId
      ? state
      : createInitialSaveState(projectId)
  const status: EditorSaveStatus =
    projectId === null
      ? "unavailable"
      : handlerReady
        ? activeState.status
        : "loading"
  const canSave = handlerReady && activeState.canSave

  const value = useMemo<CanvasSaveStatusValue>(
    () => ({
      status,
      error: activeState.error,
      canSave,
      saveNow,
    }),
    [status, activeState.error, canSave, saveNow]
  )

  const reporter = useMemo(
    () => ({ report, registerSaveNow }),
    [report, registerSaveNow]
  )

  return (
    <CanvasSaveReporterContext.Provider value={reporter}>
      <CanvasSaveStatusContext.Provider value={value}>
        {children}
      </CanvasSaveStatusContext.Provider>
    </CanvasSaveReporterContext.Provider>
  )
}

export function useCanvasSaveStatus(): CanvasSaveStatusValue {
  return useContext(CanvasSaveStatusContext)
}

export function useCanvasSaveReporter(): CanvasSaveReporter {
  const reporter = useContext(CanvasSaveReporterContext)

  if (!reporter) {
    throw new Error(
      "useCanvasSaveReporter must be used within CanvasSaveStatusProvider"
    )
  }

  return reporter
}

function createInitialSaveState(
  projectId: string | null
): SaveStatusState {
  return {
    projectId,
    status: projectId === null ? "unavailable" : "loading",
    error: null,
    canSave: false,
  }
}
