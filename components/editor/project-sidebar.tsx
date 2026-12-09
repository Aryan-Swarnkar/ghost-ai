"use client"

import {
  FolderOpen,
  Plus,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export interface ProjectSidebarProps {
  isOpen: boolean
  onClose: () => void
}

interface ProjectEmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
}

function ProjectEmptyState({
  icon: Icon,
  title,
  description,
}: ProjectEmptyStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line p-6 text-center">
      <div className="flex size-9 items-center justify-center rounded-lg bg-subtle text-copy-faint">
        <Icon className="size-4" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-copy-secondary">{title}</p>
        <p className="text-xs leading-relaxed text-copy-muted">{description}</p>
      </div>
    </div>
  )
}

export function ProjectSidebar({ isOpen, onClose }: ProjectSidebarProps) {
  return (
    <aside
      id="project-sidebar"
      aria-label="Projects"
      aria-hidden={!isOpen}
      inert={!isOpen}
      className={cn(
        "fixed top-14 bottom-0 left-0 z-40 flex w-72 flex-col overflow-hidden border-r border-line bg-surface shadow-xl transition-transform duration-300 ease-in-out motion-reduce:transition-none",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold text-copy">Projects</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close projects sidebar"
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>
      </div>

      <Tabs
        defaultValue="my-projects"
        className="flex min-h-0 flex-1 flex-col gap-0 px-3 pt-3"
      >
        <TabsList className="w-full">
          <TabsTrigger value="my-projects">My Projects</TabsTrigger>
          <TabsTrigger value="shared">Shared</TabsTrigger>
        </TabsList>

        <TabsContent
          value="my-projects"
          className="flex min-h-0 flex-1 flex-col pt-3"
        >
          <ProjectEmptyState
            icon={FolderOpen}
            title="No projects yet"
            description="Projects you create will appear here."
          />
        </TabsContent>

        <TabsContent
          value="shared"
          className="flex min-h-0 flex-1 flex-col pt-3"
        >
          <ProjectEmptyState
            icon={Users}
            title="No shared projects"
            description="Projects shared with you will appear here."
          />
        </TabsContent>
      </Tabs>

      <div className="shrink-0 border-t border-line p-3">
        <Button type="button" size="lg" className="w-full">
          <Plus />
          New project
        </Button>
      </div>
    </aside>
  )
}
