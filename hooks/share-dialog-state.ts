import type { CollaboratorDto } from "@/lib/collaborators"

export type ShareListStatus = "idle" | "loading" | "ready" | "error"

export interface ShareListState {
  status: ShareListStatus
  items: CollaboratorDto[]
  error: string | null
  requestId: number
}

export interface ShareDialogData {
  feedbackEpoch: number
  isOpen: boolean
  email: string
  copied: boolean
  copyToken: number
  list: ShareListState
  isInviting: boolean
  removingId: string | null
  error: string | null
}

export type ShareDialogAction =
  | { type: "open" }
  | { type: "close" }
  | { type: "set-email"; email: string }
  | { type: "set-error"; error: string }
  | { type: "clear-error" }
  | { type: "load-start"; requestId: number }
  | { type: "load-success"; requestId: number; items: CollaboratorDto[] }
  | { type: "load-failure"; requestId: number; error: string }
  | { type: "invite-start" }
  | {
      type: "invite-success"
      feedbackEpoch: number
      collaborator: CollaboratorDto
    }
  | { type: "invite-failure"; feedbackEpoch: number; error: string }
  | { type: "remove-start"; collaboratorId: string }
  | {
      type: "remove-success"
      feedbackEpoch: number
      collaboratorId: string
    }
  | { type: "remove-failure"; feedbackEpoch: number; error: string }
  | { type: "copy-success"; feedbackEpoch: number }
  | { type: "copy-failure"; feedbackEpoch: number; error: string }
  | { type: "copied-expired"; feedbackEpoch: number }

export function createShareDialogState(): ShareDialogData {
  return {
    feedbackEpoch: 0,
    isOpen: false,
    email: "",
    copied: false,
    copyToken: 0,
    list: {
      status: "idle",
      items: [],
      error: null,
      requestId: 0,
    },
    isInviting: false,
    removingId: null,
    error: null,
  }
}

export function shareDialogReducer(
  state: ShareDialogData,
  action: ShareDialogAction
): ShareDialogData {
  switch (action.type) {
    case "open": {
      return {
        ...state,
        isOpen: true,
        feedbackEpoch: state.feedbackEpoch + 1,
        email: "",
        copied: false,
        error: null,
      }
    }

    case "close": {
      const list: ShareListState =
        state.list.status === "loading"
          ? {
              ...state.list,
              status: state.list.items.length > 0 ? "ready" : "idle",
              error: null,
            }
          : state.list

      return {
        ...state,
        isOpen: false,
        feedbackEpoch: state.feedbackEpoch + 1,
        email: "",
        copied: false,
        error: null,
        list,
      }
    }

    case "set-email": {
      return { ...state, email: action.email, error: null }
    }

    case "set-error": {
      return { ...state, error: action.error }
    }

    case "clear-error": {
      return state.error === null ? state : { ...state, error: null }
    }

    case "load-start": {
      return {
        ...state,
        list: {
          ...state.list,
          status: "loading",
          error: null,
          requestId: action.requestId,
        },
      }
    }

    case "load-success": {
      if (state.list.requestId !== action.requestId) {
        return state
      }

      return {
        ...state,
        list: {
          status: "ready",
          items: action.items,
          error: null,
          requestId: action.requestId,
        },
      }
    }

    case "load-failure": {
      if (state.list.requestId !== action.requestId) {
        return state
      }

      return {
        ...state,
        list: {
          ...state.list,
          status: "error",
          error: action.error,
        },
      }
    }

    case "invite-start": {
      return { ...state, isInviting: true, error: null }
    }

    case "invite-success": {
      const isCurrentFeedback = state.feedbackEpoch === action.feedbackEpoch
      const listIsReady = state.list.status === "ready"

      return {
        ...state,
        isInviting: false,
        email: isCurrentFeedback ? "" : state.email,
        error: isCurrentFeedback ? null : state.error,
        list: listIsReady
          ? {
              ...state.list,
              items: state.list.items.some(
                (item) => item.id === action.collaborator.id
              )
                ? state.list.items
                : [...state.list.items, action.collaborator],
            }
          : state.list,
      }
    }

    case "invite-failure": {
      return {
        ...state,
        isInviting: false,
        error:
          state.feedbackEpoch === action.feedbackEpoch
            ? action.error
            : state.error,
      }
    }

    case "remove-start": {
      return { ...state, removingId: action.collaboratorId, error: null }
    }

    case "remove-success": {
      const isCurrentFeedback = state.feedbackEpoch === action.feedbackEpoch

      return {
        ...state,
        removingId: null,
        error: isCurrentFeedback ? null : state.error,
        list: {
          ...state.list,
          items: state.list.items.filter(
            (item) => item.id !== action.collaboratorId
          ),
        },
      }
    }

    case "remove-failure": {
      return {
        ...state,
        removingId: null,
        error:
          state.feedbackEpoch === action.feedbackEpoch
            ? action.error
            : state.error,
      }
    }

    case "copy-success": {
      if (state.feedbackEpoch !== action.feedbackEpoch) {
        return state
      }

      return {
        ...state,
        copied: true,
        copyToken: state.copyToken + 1,
        error: null,
      }
    }

    case "copy-failure": {
      if (state.feedbackEpoch !== action.feedbackEpoch) {
        return state
      }

      return { ...state, error: action.error }
    }

    case "copied-expired": {
      if (state.feedbackEpoch !== action.feedbackEpoch) {
        return state
      }

      return state.copied ? { ...state, copied: false } : state
    }

    default: {
      return state
    }
  }
}
