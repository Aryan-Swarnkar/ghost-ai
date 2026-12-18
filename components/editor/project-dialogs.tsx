"use client"

import type { FormEvent } from "react"

import { EditorDialog } from "@/components/editor/editor-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ProjectActionsState } from "@/hooks/use-project-actions"

export interface ProjectDialogsProps {
  actions: ProjectActionsState
}

const CREATE_FORM_ID = "create-project-form"
const RENAME_FORM_ID = "rename-project-form"

export function ProjectDialogs({ actions }: ProjectDialogsProps) {
  const {
    activeDialog,
    activeProject,
    name,
    projectId,
    isLoading,
    error,
    canSubmit,
    closeDialog,
    handleOpenChange,
    setName,
    submit,
  } = actions

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit()
  }

  return (
    <>
      <EditorDialog
        open={activeDialog === "create"}
        onOpenChange={handleOpenChange}
        title="Create project"
        description="Give your project a name. You can rename it later."
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={closeDialog}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={CREATE_FORM_ID}
              disabled={!canSubmit || isLoading}
            >
              {isLoading ? "Creating…" : "Create project"}
            </Button>
          </>
        }
      >
        <form
          id={CREATE_FORM_ID}
          className="space-y-4"
          onSubmit={handleFormSubmit}
        >
          <div className="space-y-2">
            <label
              htmlFor="create-project-name"
              className="text-sm font-medium text-copy-secondary"
            >
              Name
            </label>
            <Input
              id="create-project-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="My architecture"
              autoComplete="off"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-copy-muted">
              Project ID
            </span>
            <p
              aria-live="polite"
              className="overflow-hidden text-ellipsis whitespace-nowrap rounded-lg border border-line bg-page px-2.5 py-1.5 font-mono text-xs"
            >
              <span className={projectId ? "text-copy" : "text-copy-faint"}>
                {projectId || "your-project-xxxxxx"}
              </span>
            </p>
          </div>

          {error ? (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          ) : null}
        </form>
      </EditorDialog>

      <EditorDialog
        open={activeDialog === "rename" && activeProject !== null}
        onOpenChange={handleOpenChange}
        title="Rename project"
        description={
          activeProject
            ? `Currently named “${activeProject.name}”. Enter a new name below.`
            : undefined
        }
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={closeDialog}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={RENAME_FORM_ID}
              disabled={!canSubmit || isLoading}
            >
              {isLoading ? "Renaming…" : "Rename project"}
            </Button>
          </>
        }
      >
        <form
          id={RENAME_FORM_ID}
          className="space-y-2"
          onSubmit={handleFormSubmit}
        >
          <label
            htmlFor="rename-project-name"
            className="text-sm font-medium text-copy-secondary"
          >
            Name
          </label>
          <Input
            id="rename-project-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Project name"
            autoComplete="off"
            autoFocus
          />
          {error ? (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          ) : null}
        </form>
      </EditorDialog>

      <EditorDialog
        open={activeDialog === "delete" && activeProject !== null}
        onOpenChange={handleOpenChange}
        title="Delete project"
        description={
          activeProject
            ? `This will permanently delete “${activeProject.name}”. This action cannot be undone.`
            : undefined
        }
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={closeDialog}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void submit()}
              disabled={!canSubmit || isLoading}
            >
              {isLoading ? "Deleting…" : "Delete project"}
            </Button>
          </>
        }
      >
        {error ? (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        ) : null}
      </EditorDialog>
    </>
  )
}
