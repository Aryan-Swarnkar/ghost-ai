"use client"

import { useReactFlow } from "@xyflow/react"
import { useEffect } from "react"

const ZOOM_ANIMATION_MS = 200

export interface UseKeyboardShortcutsOptions {
  undo: () => void
  redo: () => void
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  const tagName = target.tagName

  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    target.closest(
      '[contenteditable="true"], [contenteditable="plaintext-only"], [role="textbox"], .nokey'
    ) !== null
  )
}

export function useKeyboardShortcuts({
  undo,
  redo,
}: UseKeyboardShortcutsOptions) {
  const { zoomIn, zoomOut } = useReactFlow()

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) {
        return
      }

      if (isEditableTarget(event.target)) {
        return
      }

      const modifier = event.metaKey || event.ctrlKey

      if (modifier && !event.altKey) {
        if (matchesLetterShortcut(event, "z")) {
          event.preventDefault()
          if (event.shiftKey) {
            redo()
          } else {
            undo()
          }
          return
        }

        if (matchesLetterShortcut(event, "y")) {
          event.preventDefault()
          redo()
          return
        }
      }

      if (modifier || event.altKey) {
        return
      }

      if (event.key === "+" || event.key === "=") {
        event.preventDefault()
        zoomIn({ duration: ZOOM_ANIMATION_MS })
        return
      }

      if (event.key === "-") {
        event.preventDefault()
        zoomOut({ duration: ZOOM_ANIMATION_MS })
      }
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [redo, undo, zoomIn, zoomOut])
}

function matchesLetterShortcut(
  event: KeyboardEvent,
  letter: "y" | "z"
): boolean {
  if (event.key.toLowerCase() === letter) {
    return true
  }

  // Keep non-Latin layouts working by falling back to the physical key only
  // when the reported key is not a Latin letter.
  if (/^[a-z]$/i.test(event.key)) {
    return false
  }

  return event.code === `Key${letter.toUpperCase()}`
}
