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

- `app/api` —  Authenticated request handlers, input validation, ownership checks, task triggering, and persistence. `app/api/internal` holds secret-protected operational routes that are not part of the user-facing API.
- `src/trigger` — Long running background jobs, AI design generation and spec generation.
- `lib` — Shared infrastructure, Drizzle client access control helpers and utilities.
- `components` — UI composition: canvas surfaces, sidebar, dialogues, and interactive elements.
- `db` — Drizzle table definitions and relations under `db/schema`; `lib/db.ts` owns the cached `pg` pool and Drizzle client.
- `drizzle` — Generated SQL migration files and metadata produced by `drizzle-kit generate`, applied with `drizzle-kit migrate`.
- `data` -  Legacy Local Directory, not used for new artifacts.

## Storage Model

- **Database**: metadata, ownership, relationships, and task run records.
- **Vercel Blob**: Private canvas snapshots at `Canvas/{projectID}.json` (long legacy project IDs use a bounded SHA-256 path under `Canvas/by-id/`) and generated specs at `specs/{projectID}/{specID}.md`.
-  Project records, spec records, and task run records belong in PostgreSQL.
-  PostgreSQL is authoritative for project identity, membership, and lifecycle. `projects.id` is the immutable public project identifier used in URLs, APIs, and foreign keys; `projects.room_id` is the immutable Liveblocks room identifier. New projects use a URL-safe slug plus a short random suffix for `id` (at most 128 characters, the Liveblocks room ID limit) and default `room_id` to a UUID. Legacy IDs longer than 128 characters keep their existing `id` so old URLs still resolve, but were assigned a UUID `room_id` during migration. Renaming changes neither identifier, and database triggers reject updates to either one.
-  Deleting a project is database-first: the project row is removed and a `deleted_projects` tombstone plus cleanup job is committed in the same transaction. After commit the cleanup job deletes the Liveblocks room and the project's canvas blob; the tombstone permanently retires both the project ID and the room ID. The protected internal cleanup route retries failed cleanup.
-  Canvas content and markdown output are stored in and retrieved from Vercel Blob. The blob URL is stored in the database (`canvasJsonPath`, `filePath`) as the reference to the artifact.
-  Canvas snapshots are validated, deterministic JSON (`version: 1`, durable node/edge fields only, with selection and drag/measure local state stripped and palette colors canonicalized from `colorId`). `GET /api/projects/[projectID]/canvas` loads the saved snapshot for the editor, and `PUT /api/projects/[projectID]/canvas` writes the snapshot conditionally (overwrite-disabled create, then `ifMatch` against the ETag read by `head()` in `writeCanvasBlob()`) and records its URL on the project; writes that race a change between that `head()` and `put()` return `409`. This only detects concurrent writes during the upload window; stronger snapshot ordering against newer saved snapshots would require the client to send the revision its snapshot is based on. Loading only restores a saved snapshot when the Liveblocks room has no nodes or edges and receives no live changes while the fetch is pending; an occupied or changed room remains authoritative with an unknown baseline and is persisted by the debounced autosave hook. Requests must be authenticated project owners or collaborators, and bodies are byte-limited (snapshots up to 512 KiB).

## Auth and Collaboration Model

- Every project has a single owner (Clerk user id).
- Projects can include additional collaborators.
- Only authenticated users can access protected routes.
- Only the owner or a matching collaborator can access project resources; project metadata mutations (rename and delete) are owner-only.
- The Shared project list resolves projects by matching a verified Clerk email address (the primary address when verified, otherwise the first verified address) against `project_collaborators.email`. Unverified addresses are ignored. Workspace access checks accept the owner or a matching collaborator.
- Collaborators are stored by normalized email only. The owner can invite and remove collaborators; the owner and collaborators can read the collaborator list. Clerk's Backend API supplies profile names and avatars for display, with email-only fallbacks when no Clerk user is found. No local user table or stored Clerk user ID is maintained.
- Liveblocks uses short-lived, room-scoped access tokens. The auth route verifies membership in PostgreSQL and calls `prepareSession()` with Clerk profile metadata, then `session.allow(roomId, ["*:write"])` for the project's `room_id`. Access is embedded in the token; no ID tokens, `usersAccesses` ACLs, or Clerk ID bindings are persisted in Liveblocks. Tokens expire after one hour.
- Removing a collaborator deletes the database row and broadcasts a best-effort `ACCESS_CHANGED` room event after commit. Access is enforced by the PostgreSQL membership check on the next token request; the broadcast is an immediate-revalidation hint, not a security boundary. Tokens issued before removal remain valid until they expire, and Liveblocks does not force-disconnect active connections.
- `/api/internal/project-cleanup` bypasses Clerk middleware and authenticates each request with a constant-time bearer check against `PROJECT_CLEANUP_SECRET` or `CRON_SECRET`. `GET` and `POST` claim and process due cleanup jobs. `vercel.json` declares a static Vercel Schedule path target that calls the route every 15 minutes (the most frequent interval Hobby allows); Vercel sends `CRON_SECRET` automatically as the bearer token.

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
6. Project identity and membership are authoritative in PostgreSQL; Liveblocks holds no persistent ACLs. Project deletion commits a tombstone and cleanup job before the Liveblocks room is deleted, and database triggers reject direct row deletes, identifier changes, and reuse of retired project or room IDs.
