# Architecture Context

## Stack

| Layer     | Technology                  | Role   |
| --------- | --------------------------- | ------ |
| Framework | Next.js + TypeScript        |  Full stack app with servers/client boundaries. |
| UI        | Tailwind + shadcn/ui        |    Component composition and styling. |
| Auth      | Clerk                |   User Identity and Route Protection. |
| Database  | Drizzle ORM + PostgreSQL    |   Relational Metadata: Projects, Collaborators, Specs, Task Runs. |
| Canvas   | Liveblock + React Flow               |      Real time collaborative canvas, presents and cursors. |
|  Background tasks. | Trigger.dev         |  Durable AI generation workflows. |
|   Artifact storage.| Vercel Blob        |   Canvas snapshots and generated markdown specs.|

## System Boundaries

- `app/api` —  Authenticated request handlers, input validation, ownership checks, task triggering, and persistence.
- `trigger` —  Long running background jobs, AI design generation and spec generation.
- `lib` — Shared infrastructure, Drizzle client access control helpers and utilities.
- `components` — UI composition: canvas surfaces, sidebar, dialogues, and interactive elements.
- `db` — Drizzle table definitions and relations under `db/schema`; `lib/db.ts` owns the cached `pg` pool and Drizzle client.
- `drizzle` — Generated SQL migration files and metadata produced by `drizzle-kit generate`, applied with `drizzle-kit migrate`.
- `data` -  Legacy Local Directory, not used for new artifacts.

## Storage Model

- **Database**: metadata, ownership, relationships, and task run records.
- **Vercel Blob**: Generated Artifacts Canvas snapshots at Canvas/{projectID}.json and specs at specs/{projectID}/{specID}.md
-  Project records, spec records, and task run records belong in PostgreSQL.
-  Project IDs are Liveblocks room IDs: a URL-safe slug of the project name plus a short random suffix, stored as `text` in `projects.id` and `project_collaborators.project_id`. Creating a project and opening its room therefore use the same identifier. Renaming a project does not change its room ID. IDs are capped at 128 characters (the Liveblocks room ID limit); long slugs are truncated to fit. Deleting a project deletes its Liveblocks room before the database row and records the ID in `deleted_projects`; project deletion, room authorization, collaborator removal, and project creation serialize on a per-project PostgreSQL advisory lock.
-  Canvas content and markdown output are stored in and retrieved from Vercel Blob.
-  The blob URL is stored in the database (canvasJsonPath, filePath) as the reference to the artifact.

## Auth and Collaboration Model

- Every project has a single owner (Clerk user id).
- Projects can include additional collaborators.
- Only authenticated users can access protected routes.
- Only the owner or a matching collaborator can access project resources; project metadata mutations (rename and delete) are owner-only.
- The Shared project list resolves projects by matching a verified Clerk email address (the primary address when verified, otherwise the first verified address) against `project_collaborators.email`. Unverified addresses are ignored. Workspace access checks accept the owner or a matching collaborator.
- Collaborators are stored by normalized email along with the Clerk user ID once they authenticate. The owner can invite and remove collaborators; the owner and collaborators can read the collaborator list. Clerk's Backend API supplies profile names and avatars, with email-only fallbacks, and resolves stored collaborator emails to Clerk user IDs when no ID has been bound yet. No local user table is maintained.
- Liveblocks uses ID tokens. The auth route locks the project, verifies membership inside the transaction, upserts the private room, grants that user's `usersAccesses` write permission, and commits before issuing the ID token via `identifyUser`. Room permissions are enforced by Liveblocks when a client connects.
- Removing a collaborator resolves their Clerk user ID (stored ID first, otherwise Clerk lookup by email), clears their Liveblocks `usersAccesses` permission inside the locked project transaction, deletes the database row, and broadcasts a best-effort `USER_REMOVED` event after commit. Liveblocks failures leave the collaborator row intact for retry; active clients reload on the event.

## Starter system designs

- Prebuilt templates are static canvas snapshots stored in the code base.
- Templates are loaded into the active live blocks room when a user imports one.
- Import can occur or canvas creation or from within the editor at any time.
- Template data follows the same node/edge schema as user created canvas.

## Invariants

1. Request handlers do not run long-lived background work
2. Metadata and large generated artifacts are stored in separate layers.
3. Auth and ownership are enforced at every mutation boundary.
4. Client components are used only when browser interactivity or real time state requires them.
5. The canvas schema must remain consistent between user created content and imported templates.
6. Project deletion, room authorization, and collaborator removal serialize on a per-project advisory lock. A deleted project's Liveblocks room is deleted before its database row and its ID is recorded in `deleted_projects`, so deleted project IDs cannot be reused or raced back into Liveblocks room access.
