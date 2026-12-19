Build the `/editor/[roomId]` workspace shell with server-side access checks. No canvas logic yet.

## Access

`/editor/[roomId]` must be a server component.

before rendering:

- Non-authenticated users redirect to the configured sign-in URL
  (`NEXT_PUBLIC_CLERK_SIGN_IN_URL`, falling back to `/sign-in` when unset).
  The full configured value is shared with `ClerkProvider`, `clerkMiddleware`,
  and server redirects; only its pathname is used for public-route matching.
- Users without project access see `AccessDenied`.
- Non-existent project also show `AccessDenied`.

Create `components/editor/access/denied` with:
- centered layout
- lock icon
- short message
- link back to `/editor`.

## Access Helpers

Create `lib/project-access.ts` with helpers for:

- getting current Identity: `userId` + primary email.
- Checking project access by owner or collaborator.

## Layout

Build a full viewport workspace layout with:

- top navbar showing the project name
- navbar actions: share button and AI sidebar toggle.
- Existing `ProjectSidebar` on the left
- current room highlighted in the sidebar.
- Central canvas plus placeholder with dark background and centered message.
- Right sidebar placeholder for future AI chat. 

The canvas area should fill the remaining space.

## Scope

Do not add real canvas logic, live blocks, AI chat, or sharing behavior yet.

## Check when done.

- `/editor/[roomId]` builds successfully.
- Access helper exists outside the page component.
- `AccessDenied` is used for missing or unauthorized projects.
- Workspace layout renders with current project context.
- No TypeScript errors.