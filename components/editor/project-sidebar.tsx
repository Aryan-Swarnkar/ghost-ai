"use client"

import Link from "next/link"
import {
  Folder,
  FolderOpen,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import type { ProjectDto } from "@/lib/projects"
import { cn } from "@/lib/utils"

export interface ProjectSidebarProps {
  isOpen: boolean
  onClose: () => void
  ownedProjects: ProjectDto[]
  sharedProjects: ProjectDto[]
  activeProjectId: string | null
  onCreateProject: () => void
  onRenameProject: (project: ProjectDto) => void
  onDeleteProject: (project: ProjectDto) => void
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

interface ProjectListItemProps {
  project: ProjectDto
  isActive: boolean
  canManage: boolean
  onRename: (project: ProjectDto) => void
  onDelete: (project: ProjectDto) => void
}

function ProjectListItem({
  project,
  isActive,
  canManage,
  onRename,
  onDelete,
}: ProjectListItemProps) {
  return (
    <div className="flex items-center gap-1 rounded-lg pr-1 transition-colors hover:bg-elevated">
      <Link
        href={`/editor/${project.id}`}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2",
          isActive && "bg-brand-dim"
        )}
      >
        <Folder
          className={cn(
            "size-4 shrink-0",
            isActive ? "text-brand" : "text-copy-faint"
          )}
        />
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "truncate text-sm font-medium",
              isActive ? "text-copy" : "text-copy-secondary"
            )}
          >
            {project.name}
          </p>
          <p className="truncate font-mono text-[0.6875rem] text-copy-faint">
            {project.id}
          </p>
        </div>
      </Link>

      {canManage ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Actions for ${project.name}`}
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-copy-faint"
              />
            }
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem onClick={() => onRename(project)}>
              <Pencil />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete(project)}
            >
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  )
}

interface ProjectListProps {
  projects: ProjectDto[]
  activeProjectId: string | null
  canManage: boolean
  onRename: (project: ProjectDto) => void
  onDelete: (project: ProjectDto) => void
}

function ProjectList({
  projects,
  activeProjectId,
  canManage,
  onRename,
  onDelete,
}: ProjectListProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pb-3">
      {projects.map((project) => (
        <ProjectListItem
          key={project.id}
          project={project}
          isActive={project.id === activeProjectId}
          canManage={canManage}
          onRename={onRename}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}

export function ProjectSidebar({
  isOpen,
  onClose,
  ownedProjects,
  sharedProjects,
  activeProjectId,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
}: ProjectSidebarProps) {
  return (
    <>
      {isOpen ? (
        <button
          type="button"
          aria-label="Close projects sidebar"
          onClick={onClose}
          className="fixed inset-x-0 top-14 bottom-0 z-30 animate-in bg-black/60 fade-in-0 backdrop-blur-xs md:hidden"
        />
      ) : null}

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
            {ownedProjects.length > 0 ? (
              <ProjectList
                projects={ownedProjects}
                activeProjectId={activeProjectId}
                canManage
                onRename={onRenameProject}
                onDelete={onDeleteProject}
              />
            ) : (
              <ProjectEmptyState
                icon={FolderOpen}
                title="No projects yet"
                description="Projects you create will appear here."
              />
            )}
          </TabsContent>

          <TabsContent
            value="shared"
            className="flex min-h-0 flex-1 flex-col pt-3"
          >
            {sharedProjects.length > 0 ? (
              <ProjectList
                projects={sharedProjects}
                activeProjectId={activeProjectId}
                canManage={false}
                onRename={onRenameProject}
                onDelete={onDeleteProject}
              />
            ) : (
              <ProjectEmptyState
                icon={Users}
                title="No shared projects"
                description="Projects shared with you will appear here."
              />
            )}
          </TabsContent>
        </Tabs>

        <div className="shrink-0 border-t border-line p-3">
          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={onCreateProject}
          >
            <Plus />
            New project
          </Button>
        </div>
      </aside>
    </>
  )
}
