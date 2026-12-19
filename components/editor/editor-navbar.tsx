"use client"

import { UserButton } from "@clerk/nextjs"
import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Share2,
} from "lucide-react"

import { Button } from "@/components/ui/button"

export interface EditorNavbarProps {
  isSidebarOpen: boolean
  onToggleSidebar: () => void
  projectName?: string
  isShareOpen?: boolean
  onOpenShare?: () => void
  isAiSidebarOpen?: boolean
  onToggleAiSidebar?: () => void
}

export function EditorNavbar({
  isSidebarOpen,
  onToggleSidebar,
  projectName,
  isShareOpen = false,
  onOpenShare,
  isAiSidebarOpen = false,
  onToggleAiSidebar,
}: EditorNavbarProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 grid h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center border-b border-line bg-surface px-3">
      <div className="flex items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={
            isSidebarOpen ? "Close projects sidebar" : "Open projects sidebar"
          }
          aria-expanded={isSidebarOpen}
          aria-controls="project-sidebar"
          onClick={onToggleSidebar}
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="size-5" />
          ) : (
            <PanelLeftOpen className="size-5" />
          )}
        </Button>
      </div>

      <div className="flex min-w-0 items-center justify-center px-2">
        {projectName ? (
          <h1
            className="w-full truncate text-center text-sm font-medium text-copy"
            title={projectName}
          >
            {projectName}
          </h1>
        ) : null}
      </div>

      <div className="flex items-center justify-end gap-1.5">
        {onOpenShare ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Share project"
            aria-haspopup="dialog"
            aria-expanded={isShareOpen}
            onClick={onOpenShare}
          >
            <Share2 />
            <span className="hidden sm:inline">Share</span>
          </Button>
        ) : null}
        {onToggleAiSidebar ? (
          <Button
            id="ai-sidebar-toggle"
            type="button"
            variant="ghost"
            size="icon"
            aria-label={
              isAiSidebarOpen ? "Close AI sidebar" : "Open AI sidebar"
            }
            aria-expanded={isAiSidebarOpen}
            aria-controls="ai-sidebar"
            onClick={onToggleAiSidebar}
          >
            {isAiSidebarOpen ? (
              <PanelRightClose className="size-5" />
            ) : (
              <PanelRightOpen className="size-5" />
            )}
          </Button>
        ) : null}
        <UserButton />
      </div>
    </header>
  )
}
