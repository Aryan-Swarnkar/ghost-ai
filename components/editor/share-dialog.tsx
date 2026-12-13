"use client"

import type { FormEvent } from "react"
import { Check, Copy, Loader2, UserMinus } from "lucide-react"

import { EditorDialog } from "@/components/editor/editor-dialog"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ShareDialogState } from "@/hooks/use-share-dialog"
import type { CollaboratorDto } from "@/lib/collaborators"

const INVITE_FORM_ID = "share-project-invite-form"

export interface ShareDialogProps {
  actions: ShareDialogState
  projectName: string
  canManageAccess: boolean
}

export function ShareDialog({
  actions,
  projectName,
  canManageAccess,
}: ShareDialogProps) {
  const {
    isOpen,
    list,
    email,
    isInviting,
    removingId,
    copied,
    error,
    closeDialog,
    handleOpenChange,
    setEmail,
    invite,
    remove,
    copyLink,
    retryLoad,
  } = actions

  function handleInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void invite()
  }

  return (
    <EditorDialog
      open={isOpen}
      onOpenChange={handleOpenChange}
      title="Share project"
      description={
        canManageAccess
          ? `Invite teammates to “${projectName}” or copy the project link.`
          : `People with access to “${projectName}”.`
      }
      className="sm:max-w-md"
      footer={
        <Button type="button" variant="outline" onClick={closeDialog}>
          Done
        </Button>
      }
    >
      <div className="space-y-4">
        {canManageAccess ? (
          <>
            <form
              id={INVITE_FORM_ID}
              className="space-y-2"
              onSubmit={handleInviteSubmit}
            >
              <label
                htmlFor="share-collaborator-email"
                className="text-sm font-medium text-copy-secondary"
              >
                Invite by email
              </label>
              <div className="flex items-start gap-2">
                <Input
                  id="share-collaborator-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="teammate@example.com"
                  autoComplete="email"
                  inputMode="email"
                  autoFocus
                  disabled={isInviting}
                />
                <Button
                  type="submit"
                  form={INVITE_FORM_ID}
                  disabled={
                    email.trim().length === 0 ||
                    list.status === "loading" ||
                    isInviting
                  }
                >
                  {isInviting ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Inviting…
                    </>
                  ) : (
                    "Invite"
                  )}
                </Button>
              </div>
            </form>

            <Button
              type="button"
              variant="outline"
              className="w-full justify-start"
              onClick={() => void copyLink()}
            >
              {copied ? <Check /> : <Copy />}
              <span aria-live="polite">
                {copied ? "Copied!" : "Copy project link"}
              </span>
            </Button>
          </>
        ) : null}

        {list.status === "error" && list.error ? (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
          >
            <p>{list.error}</p>
            <button
              type="button"
              className="shrink-0 text-xs font-medium underline underline-offset-2"
              onClick={retryLoad}
            >
              Try again
            </button>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
          >
            <p>{error}</p>
          </div>
        ) : null}

        <section
          aria-labelledby="share-collaborators-heading"
          aria-busy={list.status === "loading"}
          className="space-y-2"
        >
          <div className="flex items-center justify-between">
            <h3
              id="share-collaborators-heading"
              className="text-xs font-medium text-copy-muted"
            >
              Collaborators
            </h3>
            {list.status !== "loading" && list.items.length > 0 ? (
              <span className="text-xs text-copy-faint">
                {list.items.length}
              </span>
            ) : null}
          </div>

          {list.status === "loading" ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 py-6 text-sm text-copy-muted"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Loading collaborators…
            </div>
          ) : list.items.length > 0 ? (
            <ul className="max-h-64 space-y-1 overflow-y-auto pr-1">
              {list.items.map((collaborator) => (
                <CollaboratorRow
                  key={collaborator.id}
                  collaborator={collaborator}
                  canManageAccess={canManageAccess}
                  isRemoving={removingId === collaborator.id}
                  removalDisabled={removingId !== null}
                  onRemove={() => void remove(collaborator.id)}
                />
              ))}
            </ul>
          ) : list.status === "error" ? null : (
            <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center">
              <p className="text-sm text-copy-secondary">
                No collaborators yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-copy-muted">
                {canManageAccess
                  ? "Invite someone by email to start collaborating."
                  : "The owner has not added anyone else yet."}
              </p>
            </div>
          )}
        </section>

        {!canManageAccess ? (
          <p className="rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-relaxed text-copy-muted">
            Only the project owner can manage collaborators.
          </p>
        ) : null}
      </div>
    </EditorDialog>
  )
}

interface CollaboratorRowProps {
  collaborator: CollaboratorDto
  canManageAccess: boolean
  isRemoving: boolean
  removalDisabled: boolean
  onRemove: () => void
}

function CollaboratorRow({
  collaborator,
  canManageAccess,
  isRemoving,
  removalDisabled,
  onRemove,
}: CollaboratorRowProps) {
  return (
    <li className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
      <Avatar>
        {collaborator.imageUrl ? (
          <AvatarImage src={collaborator.imageUrl} alt="" />
        ) : null}
        <AvatarFallback className="bg-subtle text-copy-muted">
          {getInitials(collaborator)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-copy">
          {collaborator.name ?? collaborator.email}
        </p>
        {collaborator.name ? (
          <p className="truncate text-xs text-copy-muted">
            {collaborator.email}
          </p>
        ) : null}
      </div>

      {canManageAccess ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-copy-faint"
          aria-label={`Remove ${collaborator.email}`}
          onClick={onRemove}
          disabled={removalDisabled}
        >
          {isRemoving ? (
            <Loader2 className="animate-spin" />
          ) : (
            <UserMinus />
          )}
        </Button>
      ) : null}
    </li>
  )
}

function getInitials(collaborator: CollaboratorDto): string {
  const source = (collaborator.name ?? collaborator.email).trim()

  if (source.length === 0) {
    return "?"
  }

  const words = source.split(/\s+/).filter(Boolean)

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase()
  }

  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
}
