# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Phase 4 — Projects

## Current Goal

- Feature 10 — Liveblocks setup: typed presence and user metadata, a lazily cached Liveblocks Node client, deterministic cursor colors, and the authenticated room-token route are implemented; Feature 10 is complete.

## Completed

- Next.js boilerplate cleanup: Tailwind-only `globals.css`, minimal centered Ghost AI page, unused public SVGs removed.
- Feature 01 — Design System:
  - Initialized shadcn/ui with the Base UI `base-nova` style, RSC, TypeScript, and lucide icons.
  - Added Button, Card, Dialog, Input, Tabs, Textarea, and ScrollArea.
  - Installed `lucide-react` and the `cn` class-merging package.
  - Created `lib/utils.ts` exporting `cn`.
  - Added the dark-only Ghost AI theme in `app/globals.css` and enabled the `dark` class in `app/layout.tsx`.
- Feature 02 — Editor Chrome:
  - Added `components/editor/editor-navbar.tsx` with a fixed three-section navbar and a controlled sidebar toggle using `PanelLeftOpen` / `PanelLeftClose`.
  - Added `components/editor/project-sidebar.tsx` as a floating, transform-animated sidebar that does not push canvas content, with a Projects header, My Projects / Shared tabs, empty states, and a full-width New project action.
  - Added `components/editor/editor-dialog.tsx` as a reusable dialog pattern supporting title, description, body, and footer actions using the Ghost AI theme tokens.
  - No `components/ui/*` files were modified.
- Feature 03 — Authentication:
  - Installed `@clerk/ui` and wrapped the root layout in `ClerkProvider` with Clerk's Dark theme.
  - Mapped Clerk appearance variables to Ghost AI CSS tokens so auth UI contains no hardcoded colors.
  - Added responsive split-panel sign-in and sign-up pages under the `(auth)` route group.
  - Added root `proxy.ts` protecting every route except the sign-in and sign-up paths, plus resource-level `auth.protect()` on `/editor`.
  - `/` redirects authenticated users to `/editor` and signed-out users to the sign-in path.
  - Added a minimal `/editor` shell and Clerk's built-in `UserButton` in the navbar right section.
- Feature 04 — Project dialogs:
  - Added the `/editor` home with centered copy and a `New Project` action that opens the create dialog.
  - Added a `slugify` helper and a live slug preview in the create dialog.
  - Added a dedicated hook for dialog, form, and loading state across create, rename, and delete.
  - Added the create, rename, and delete dialogs: rename is prefilled and auto-focused, Enter submits, and delete uses a destructive confirmation.
  - Wired sidebar create/rename/delete actions and mock owned/shared project data; owner-only actions are hidden for collaborator projects.
  - Added the mobile backdrop scrim and tap-outside close.
- Feature 05 — Drizzle ORM setup:
  - Replaced Prisma with `drizzle-orm` and `drizzle-kit`; removed the Prisma runtime, CLI, config, generated contract, and migration packages.
  - Added `db/schema/project.ts` with the `projects` and `project_collaborators` tables, indexes, unique constraint, cascade foreign key, relations, and inferred types.
  - Added `lib/db.ts`: a `pg` pool cached on `globalThis` in development plus the Drizzle client with schema.
  - Added `drizzle.config.ts` loading `.env.local` first and `.env` as a fallback.
  - Added `db:generate`, `db:migrate`, and `db:studio` scripts.
  - Generated and applied `drizzle/0000_init.sql`, then verified tables, indexes, constraints, the status enum, and an empty `db.select().from(projects)` query.
  - Dropped the empty `User` / `Post` tables and the `prisma` metadata schema; the `ppg` schema was left untouched.
- Feature 06 — Project API routes:
  - Added `GET /api/projects` returning only the signed-in user's owned projects.
  - Added `POST /api/projects` with a default `Untitled Project` name and schema-generated UUID IDs.
  - Added `PATCH /api/projects/[projectID]` for renaming and `DELETE /api/projects/[projectID]` for deletion.
  - Enforced owner-only mutations: unknown projects return `404`, non-owner mutations return `403`.
  - Added explicit `auth()` checks returning `401` from every route and changed the proxy to return `401` JSON for signed-out `/api/*` requests instead of redirecting.
  - Kept the editor UI on mock data; no UI wiring was added.
- Feature 07 — Wire editor home:
  - Made `/editor` a server-fetching page: owned projects and shared projects are loaded in parallel and passed into the sidebar with no client-side fetch for the initial render.
  - Added shared-project lookup by the signed-in user's verified Clerk email and membership checks for workspace access.
  - Added `hooks/use-project-actions.ts` for create, rename, and delete dialog state and mutation calls.
  - Create generates a short suffix, builds a slug-based room ID, calls `POST /api/projects`, and navigates to `/editor/[projectID]`.
  - Rename stores the target project ID and current name, calls `PATCH`, and refreshes the route on success.
  - Delete calls `DELETE`; it redirects to `/editor` when the active workspace is removed and refreshes otherwise.
  - Added the create dialog room-ID preview, rename prefill, delete confirmation, and inline API error messages.
  - Added a minimal `/editor/[projectID]` workspace shell with owner/collaborator access checks.
  - Replaced the mock project source with real project DTOs and removed `lib/mock-projects.ts` and `hooks/use-project-dialogs.ts`.
  - Changed project IDs to room IDs (`slug + short suffix`) stored as `text`; `POST /api/projects` accepts a validated client ID and returns `409` for duplicates.
  - Opted `/editor/[projectID]` out of instant-navigation validation with `export const instant = false`; Clerk auth and project membership gate the whole page, so blocking navigation is intentional.
- Feature 08 — Editor workspace shell:
  - Renamed the workspace route to `/editor/[roomId]` and kept it a server component with access checks before rendering.
  - Added `lib/project-access.ts` with `getCurrentIdentity()` and `getProjectAccess()`, covering owner and case-insensitive collaborator access.
  - Signed-out visitors redirect to the configured sign-in URL; missing, invalid, and unauthorized rooms render `AccessDenied`.
  - Added `components/editor/access/denied.tsx` with a centered lock icon, short message, and link back to `/editor`.
  - Extended the editor navbar with the active project name, a disabled share placeholder, and a working AI sidebar toggle.
  - Added `components/editor/ai-sidebar.tsx` as a fixed right-side placeholder for future AI chat.
  - Added a full-viewport canvas placeholder with the project name and room ID, and highlighted the active room in `ProjectSidebar` with `aria-current`.
  - Replaced `getProjectForUser` in `lib/projects.ts` with the shared `getProjectAccess` helper; project listings remain server-fetched.
- Feature 09 — Share dialog:
  - Added a working `Share` button to the workspace navbar and a share dialog with invite, collaborator list, remove, and copy-link actions.
  - Added `GET` and `POST /api/projects/[projectID]/collaborators` plus `DELETE /api/projects/[projectID]/collaborators/[collaboratorId]`.
  - Enforced owner-only invite and remove actions on the server; collaborators can read the list but cannot manage access.
  - Added `lib/clerk-users.ts` to enrich stored collaborator emails with Clerk display names and avatars in batches, falling back to email-only rows when no Clerk user is found.
  - Added `lib/collaborators.ts` for collaborator DTOs, email validation, lowercase normalization, case-insensitive duplicate detection, and database mutations.
  - Added `hooks/use-share-dialog.ts` and `components/editor/share-dialog.tsx`; the dialog fetches fresh collaborators when opened and updates local state after invites and removals.
  - Copy link writes the absolute `/editor/[roomId]` URL to the clipboard and shows `Copied!` for two seconds.
  - Added the generated shadcn `avatar` primitive. No local user table was added and no database migration was required.
  - Extended `getProjectAccess()` with `isOwner` so the workspace can pass a server-derived access level into the client.
- Feature 10 — Liveblocks setup:
  - Configured `liveblocks.config.ts` with typed `Presence` (`cursor`, `isThinking`) and `UserMeta` (`id`, `name`, `avatar`, `color`); unused type maps fall back to Liveblocks defaults.
  - Added `lib/liveblocks.ts` with a lazily cached `Liveblocks` Node client that reads `LIVEBLOCKS_SECRET_KEY` on first use.
  - Added `lib/cursor-colors.ts` with a fixed ten-color palette and `getCursorColor(userId)`, a deterministic char-code hash.
  - Added `POST /api/liveblocks-auth`: requires Clerk auth (`401`), reads and validates the `room` body field (`400`), verifies project access through `userHasProjectAccess` (`403`), ensures a private room exists with `getOrCreateRoom`, and returns a room-scoped access token with Clerk name, avatar, and deterministic cursor color.
  - Added `userHasProjectAccess()` to `lib/project-access.ts` and enriched `getCurrentIdentity()` with the Clerk profile fields needed by the auth route.
  - Documented `LIVEBLOCKS_SECRET_KEY` in `.env.example`.

## In Progress

- None — Feature 10 is complete.

## Next Up

- Build the collaborative canvas and Liveblocks room provider inside `/editor/[roomId]`.

## Open Questions

- Should `GET /api/projects` paginate or cap results, and should `POST /api/projects` enforce a per-owner project quota? Feature 06 intentionally leaves both unbounded because the spec only requires owner-scoped CRUD; this needs a product decision before the UI depends on the full-list response.
- Should the workspace project sidebar open by default so the active room highlight is immediately visible? Feature 08 keeps the existing closed-by-default floating sidebar behavior.

## Architecture Decisions

- shadcn/ui uses CSS variable theming. Its semantic tokens are mapped to the Ghost AI dark palette rather than shadcn's default light/dark themes.
- shadcn is configured with the Base UI implementation (`base-nova`), not the legacy Radix implementation.
- `cn()` is provided by the `cn` package and re-exported from `lib/utils.ts` (requires Node 22+).
- The application is dark-only: dark tokens are applied at `:root`, with the `dark` class present on `<html>` so generated `dark:` variants activate.
- Generated `components/ui/*` files are protected and must not be hand-edited. Add new primitives with `npx shadcn@latest add <name>`.
- Editor chrome state is controlled by the parent screen: `EditorNavbar` receives `isSidebarOpen` / `onToggleSidebar` plus optional workspace name and AI-sidebar state; `ProjectSidebar` receives `isOpen` / `onClose` and `activeProjectId`.
- The editor navbar is a fixed 3.5rem bar; the project sidebar is fixed below it and slides with transforms, so opening it never reflows the canvas.
- Feature UI uses the Tailwind token utilities exposed in `globals.css`: `bg-page`, `bg-surface`, `bg-elevated`, `bg-subtle`, `border-line`, `border-line-subtle`, `text-copy`, `text-copy-secondary`, `text-copy-muted`, `text-copy-faint`, `bg-brand`, `text-brand`, `bg-ai`, and `text-ai-text`.
- The reusable dialog pattern wraps the generated shadcn Dialog primitives instead of modifying `components/ui/dialog.tsx`.
- Clerk middleware performs early signed-out redirects for page routes and returns `401` JSON for signed-out `/api/*` requests, while protected server resources also verify `auth()`. `createRouteMatcher` is not used because it is deprecated in `@clerk/nextjs` 7.
- Sign-in and sign-up destinations are read from the standard `NEXT_PUBLIC_CLERK_SIGN_IN_URL` and `NEXT_PUBLIC_CLERK_SIGN_UP_URL` variables with `/sign-in` and `/sign-up` fallbacks. Relative paths and absolute URLs are supported: the full value is shared with `ClerkProvider`, `clerkMiddleware`, and redirects, while only its pathname is used for public-route matching.
- Clerk uses the `dark` theme from `@clerk/ui/themes`; appearance variables map to Ghost AI CSS tokens rather than literal colors.
- Clerk's `colorNeutral` and `colorBorder` are contrast-role variables, not surface tokens: Clerk generates its `neutralAlpha*` text/icon/hover scales from `colorNeutral` and its `borderAlpha*` scales from `colorBorder`. On this dark-only theme both must map to light Ghost AI text tokens, otherwise outline buttons and ghost actions render dark-on-dark.
- Auth screens live in `app/(auth)` with a two-panel desktop layout and a form-only mobile layout.
- `/editor` currently renders the editor chrome shell; canvas content is added by the later canvas feature.
- The editor UI uses database-backed project DTOs passed from the `/editor` server page; `lib/mock-projects.ts` was removed. Owned and shared projects are separate props.
- Project dialog state, form state, loading state, and API mutations live in `hooks/use-project-actions.ts`. Create navigates to the new workspace, rename refreshes the route, and delete redirects from the active workspace or refreshes.
- `EditorShell` owns sidebar state, AI-sidebar state, project actions, and an optional active project; `ProjectSidebar` receives `ownedProjects` / `sharedProjects`, `activeProjectId`, and action callbacks. Owner-only checks in the sidebar are presentation only; the project API enforces ownership at every mutation boundary.
- Sidebar project actions use the Base UI `dropdown-menu` primitive generated by shadcn. Existing generated `components/ui/*` files were not edited.
- The mobile sidebar scrim is below the `md` breakpoint and closes the sidebar on outside tap. The desktop sidebar remains a floating overlay without a scrim.
- Drizzle is the ORM: schemas live in `db/schema`, the cached `pg` pool and client in `lib/db.ts`, and generated SQL migrations in `drizzle/`. Migrations are generated with `npm run db:generate` and applied with `npm run db:migrate`; `db:studio` opens Drizzle Studio.
- Drizzle uses snake_case database identifiers and camelCase TypeScript keys. `updated_at` is maintained by Drizzle's `$onUpdate` on ORM updates; raw SQL updates must set it explicitly or use a database trigger.
- The Next.js runtime automatically loads `.env.local` first, then `.env`; `drizzle.config.ts` explicitly loads the same files for drizzle-kit commands. Standalone scripts must load the environment before importing `lib/db.ts`, because the `pg` pool reads `DATABASE_URL` at module evaluation.
- The database remains the existing Prisma Postgres instance; only the ORM changed. The `ppg` schema is Prisma Postgres platform internals and must not be dropped.
- Project API routes are owner-scoped for mutations: `GET /api/projects` lists projects whose `owner_id` matches the authenticated Clerk user ID. Shared projects are resolved server-side by matching the signed-in user's verified Clerk email against `project_collaborators.email`. The collaborator API now exposes listing to project members and invite/remove to the owner only.
- Clerk's `auth.protect()` returns `404` for signed-out non-document requests, so API routes call `auth()` and return `401` explicitly. The proxy handles the same `401` for signed-out `/api/*` requests before a handler runs.
- Project mutations validate the request body and room ID first (`400`), return `404` for unknown projects, `403` for non-owner mutations, and `409` for duplicate create IDs. Both access checks happen before any write.
- API responses use `{ project }`, `{ projects }`, or `{ error }` shapes. Project DTOs expose the room ID, name, description, status, canvas path, and ISO timestamps, but not `ownerId`.
- `POST /api/projects` defaults an absent or `null` name to `Untitled Project`; explicit whitespace-only names are rejected. A valid client-generated room ID is accepted so the create preview matches the stored project; an omitted ID falls back to a UUID. No sequential IDs are generated.
- Project IDs are also Liveblocks room IDs: a slugified project name plus a six-character random suffix. `projects.id` and `project_collaborators.project_id` are `text`, and the migration drops and re-adds the foreign key around the type change so PostgreSQL can alter both columns. Renaming a project keeps its room ID stable.
- `/editor` fetches owned and shared projects on the server in parallel; the client only fetches for create, rename, and delete mutations.
- `/editor/[roomId]` is the workspace route. It resolves the Clerk identity and project access through `lib/project-access.ts` before rendering; missing, invalid, and unauthorized rooms render `AccessDenied` rather than the 404 page.
- The create dialog generates a suffix when it opens, so the room-ID preview stays stable while the user types. Delete compares the target project ID with the active workspace ID to decide between redirecting home and refreshing.
- Project API routes are dynamic because `auth()` reads request state; no route caching or `dynamic` config is used under Cache Components.
- `/editor/[roomId]` exports `instant = false` because request-time Clerk auth and project access checks must resolve before any meaningful editor UI can render; Next.js still prerenders and streams the route, but instant-navigation validation is disabled for this segment.
- Project access for the workspace is centralized in `lib/project-access.ts`: `getCurrentIdentity()` returns the Clerk user ID plus verified email, and `getProjectAccess()` accepts the owner or a collaborator matched by lowercase email.
- The workspace reuses `EditorShell`, `EditorNavbar`, and `ProjectSidebar`. The navbar shows the active project name, a working Share button, and an AI toggle; the active room is highlighted with `aria-current`.
- The right AI sidebar is a fixed transform-animated placeholder panel. No Liveblocks, React Flow, or AI chat behavior is wired yet.
- The AI sidebar is non-modal and has no focus trap. Closing it from its own close button restores focus to the navbar AI toggle after the panel is hidden; closing from the navbar toggle leaves focus on that toggle.
- Shared project listings select distinct project rows, so multiple collaborator rows that match only because of case-insensitive email comparison cannot duplicate a project in the sidebar.
- Collaborator emails are normalized to lowercase on write; duplicate detection and access checks are case-insensitive. No schema migration was needed because the existing unique constraint remains an additional exact-match guard.
- Collaborator management lives in `lib/collaborators.ts`; routes stay thin and call shared list/invite/remove functions. `findProjectOwnership()` is exported from `lib/projects.ts` and is reused by project mutations and collaborator mutations.
- `GET /api/projects/[projectID]/collaborators` requires project membership. `POST` and `DELETE` are owner-only and re-check ownership before any write; client-side hiding is presentation only.
- Collaborator profile enrichment is best-effort: `lib/clerk-users.ts` batches emails in groups of 100 through the Clerk Backend API, maps `fullName` (then `username`) and `imageUrl`, and logs/falls back to email-only rows if Clerk is unavailable. No local user table is introduced.
- The share dialog fetches the collaborator list when it opens instead of preloading it on every workspace visit. Invite and remove responses update local state directly; `cache: "no-store"` keeps the list fresh.
- The navbar Share button is controlled by `EditorShell` and only appears for an active project. `canManageSharing` is derived from `getProjectAccess()` on the server and passed down; collaborators receive a read-only dialog without invite, remove, or copy actions.
- Copy link is owner-only. It uses the current `window.location.origin` plus `/editor/[roomId]`; no environment variable or stored project URL is needed. The temporary `Copied!` state lasts two seconds.
- The share dialog displays stored collaborators only (no owner row). It uses the generated Base UI `avatar` primitive and falls back to initials when Clerk has no image.
- Share-dialog state is a project-keyed state machine in `hooks/share-dialog-state.ts`. The collaborator list explicitly tracks `idle`, `loading`, `ready`, and `error` plus a request ID, so only the latest load can apply. A successful mutation merges by collaborator ID when the list is ready; when the list is incomplete or a newer load started, it triggers a fresh load instead of appending to partial data. Dialog open/close changes only gate ephemeral feedback. `EditorShell` keys the share-dialog host by active project ID, so state and in-flight responses never cross projects. Load failures remain separate from mutation errors.
- Liveblocks uses access-token auth: `prepareSession()` with Clerk profile metadata, `session.allow(room, ["*:write"])`, and `session.authorize()`. The token is scoped to one project room, and the route re-checks project membership before creating it. ID tokens were not used because they require per-user room permissions and the spec calls for a session token.
- The Liveblocks Node client is lazily constructed on first use and cached on `globalThis`, so importing the route or building the app does not require `LIVEBLOCKS_SECRET_KEY`.
- Project `roomId`s are Liveblocks room IDs. The auth route ensures the room exists with `getOrCreateRoom(room, { defaultAccesses: [] })`, which creates a private room only when needed; existing rooms are left unchanged.
- The Liveblocks auth route returns `403` for both unknown and unauthorized projects, matching the boolean `userHasProjectAccess()` helper and avoiding project-ID enumeration at the token boundary.
- Cursor colors come from a fixed ten-color palette and a stable char-code hash of the Clerk user ID. Palette order is part of the behavior; reordering it changes existing users' colors.
- `getCurrentIdentity()` now includes the Clerk display name and avatar alongside the user ID and verified email, so the Liveblocks auth route can issue user metadata without a second Clerk profile lookup.
- `liveblocks.config.ts` declares only `Presence` and `UserMeta`; omitted type maps fall back to Liveblocks defaults. The default empty `Storage`, `RoomEvent`, `ThreadMetadata`, and `RoomInfo` declarations were removed to clear `@typescript-eslint/no-empty-object-type`.
- Project IDs are capped at 128 characters, Liveblocks' room ID limit. `buildRoomId()` truncates the slug to fit the generated suffix, trims trailing separators, and re-validates the result, so long project names create a shortened ID instead of an invalid room.
- Deleting a project deletes its Liveblocks room with `deleteRoom()` before deleting the database row. Room deletion is idempotent and removes Yjs, Storage, and thread data; if it fails, the project remains and deletion can be retried, so an old room ID cannot be claimed to reach deleted content.
- Only verified Clerk email addresses identify a user for collaboration. The primary address is used when verified; otherwise the first verified address is used, and unverified addresses are ignored for shared-project listings, access checks, and invites.

## Session Notes

- Commands used:
  - `npx shadcn@latest init -d -y --no-monorepo --no-rtl`
  - `npx shadcn@latest add button card dialog input tabs textarea scroll-area -y`
- Dark theme maps `ui-context.md` tokens to shadcn semantics: page `#080809`, card `#111114`, popover `#18181c`, accent cyan `#00c8d4`, AI indigo `#6457f9`.
- Geist Sans/Mono are mapped to `--font-sans` / `--font-mono`; `--radius` is `0.75rem`.
- Verification passed: `npm run build`, all seven component modules imported, `cn("p-2", "p-4")` returned `p-4`, and the compiled CSS contains no light shadcn theme values.
- `AGENTS.md` now references the context docs at `templates/context/*`, matching the repository layout.
- Feature 02 added `components/editor/editor-navbar.tsx`, `components/editor/project-sidebar.tsx`, and `components/editor/editor-dialog.tsx`.
- Feature 02 verification passed: `npx tsc --noEmit`, `npm run lint`, and `npm run build`.
- `ui-context.md` layout patterns now describe the editor as a canvas with floating overlay sidebars rather than a content-pushing split.
- `code-standards.md` token examples were corrected to the utility names actually exposed by `globals.css` (`bg-page`, `border-line`, and so on).
- Feature 03 command used: `npm install @clerk/ui`.
- Feature 03 added `proxy.ts`, `lib/auth-routes.ts`, `lib/clerk-appearance.ts`, `components/loading-screen.tsx`, `components/editor/editor-shell.tsx`, `app/(auth)/layout.tsx`, the sign-in and sign-up catch-all pages, `app/editor/page.tsx`, and the `/` and `/editor` loading files.
- Feature 03 modified `app/layout.tsx`, `app/page.tsx`, and `components/editor/editor-navbar.tsx`. No `.env.local` values or Clerk env var names were changed.
- Feature 03 verification passed: `npx tsc --noEmit`, `npm run lint`, and `npm run build`.
- Signed-out smoke test passed: `/editor` and `/` both returned `307 Temporary Redirect` to `/sign-in` with a `redirect_url`, and `/sign-in` returned `200`.
- `ui-context.md` layout patterns now include the two-panel desktop auth layout with a form-only mobile state.
- Fixed Clerk dark-on-dark contrast in `lib/clerk-appearance.ts`: `colorNeutral` was mapped to `--bg-subtle` (near-black), poisoning Clerk's generated `neutralAlpha*` scale used by social sign-in labels and UserButton "Manage account" / "Sign out" actions. It now maps to `--text-primary`; `colorBorder` now maps to `--text-secondary` so low-alpha outlines remain visible. Affects `/sign-in`, `/sign-up`, and the UserButton popover.
- Verified the fix with `npx tsc --noEmit` and `npm run lint`, plus headless Chrome screenshots of `/sign-in` and `/sign-up` confirming the GitHub/Google labels, provider icons, and outline borders are legible.
- Feature 04 command used: `npx shadcn@latest add dropdown-menu -y`.
- Feature 04 added `lib/slug.ts`, `lib/mock-projects.ts`, `hooks/use-project-dialogs.ts`, `components/editor/editor-home.tsx`, `components/editor/project-dialogs.tsx`, and `components/ui/dropdown-menu.tsx`.
- Feature 04 modified `components/editor/editor-shell.tsx` and `components/editor/project-sidebar.tsx`; the navbar and pre-existing `components/ui/*` files were untouched.
- Feature 04 verification passed: `npx tsc --noEmit`, `npm run lint`, and `npm run build`. `slugify` was smoke-tested with mixed case, punctuation, and empty input.
- Review fixes: aligned the Clerk Server Action examples on `auth.protect()` and its documented 401 rejection, added the missing `revalidatePath` import, corrected the `jsonwebtoken` claim guidance, and updated `lib/auth-routes.ts` to preserve absolute Clerk sign-in/sign-up URLs while matching public routes by pathname.
- Review fix verification passed: `npx tsc --noEmit`, `npm run lint`, and `npm run build`. `auth-routes` was smoke-tested with relative, absolute, fallback, and invalid URL values; signed-out `/` and `/editor` still redirect to `/sign-in`.
- Review fixes: documented that `auth.protect()` returns `404` instead of `401` for signed-out non-document requests in Clerk Core 2 (v6), clarified synchronous `auth().protect()` as v5-only versus `await auth.protect()` for v6+, and updated `slugify` to preserve Unicode letters and numbers so non-Latin names produce slugs while whitespace-only names remain invalid.
- Review fix verification passed: `npx tsc --noEmit`, `npm run lint`, and `npm run build`. `slugify` was smoke-tested with `東京`, accented Latin, Arabic, whitespace-only, punctuation-only, numeric, and mixed input.
- Review fixes: added a manual `auth()` Server Action pattern that returns a serializable `signed-out` result for client-managed sign-in recovery, and clarified that a `404` is an authorization failure rather than a sign-in signal.
- Review fix verification passed: `npx tsc --noEmit`, `npm run lint`, and `npm run build`.
- Review fixes: documented that `clerkMiddleware` in `proxy.ts` redirects signed-out or expired sessions before a Server Action runs on non-public routes, so the client-managed `signed-out` branch only applies where the middleware lets the request through or the proxy policy changes.
- Review fix verification passed: `npx tsc --noEmit`, `npm run lint`, and `npm run build`.
- Feature 05 commands used: `npm uninstall prisma @prisma/orm-family-sql @prisma/orm-framework @prisma/orm-postgres @prisma/orm-target-postgres @prisma/orm-toolchain temporal-polyfill`, `npm install drizzle-orm@0.45.4`, and `npm install -D drizzle-kit@0.31.11`.
- Feature 05 added `db/schema/project.ts`, `db/schema/index.ts`, `lib/db.ts`, `drizzle.config.ts`, and the generated `drizzle/0000_init.sql` / `drizzle/meta` files.
- Feature 05 removed `prisma/`, `migrations/`, `prisma.config.ts`, `prisma-8.md`, `.gitattributes`, `.claude/`, `.cursor/`, `.devin/`, the four Prisma skill directories under `.agents/skills/`, and the `prisma-client-api` entry in `skills-lock.json`.
- Feature 05 modified `package.json` (Drizzle scripts; removed `prebuild` and `contract:emit`) and `eslint.config.mjs` (removed Prisma/migration ignores, added `skills/**`).
- Database cleanup dropped `public."Post"`, `public."User"`, and schema `prisma`; the `ppg` schema remains.
- Drizzle migration verification passed: `npm run db:migrate` created `projects`, `project_collaborators`, `project_status`, the expected indexes and constraints, and `drizzle.__drizzle_migrations`; a `tsx` smoke test returned `PROJECT_ROWS []`.
- Feature 05 final verification passed: `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js .`, and `npm run build` (compiled in 12.4s; TypeScript 10.1s; all 7 static pages generated).
- Note: `npx tsc` and `npm run lint` stalled on this OneDrive path; invoking the local binaries directly completed normally.
- `LayoutProps` in `app/layout.tsx` is a Next.js-generated global in `.next/types`; run `npm run build` before a standalone `tsc` check after deleting `.next`.
- Feature 06 added `lib/api.ts` (JSON body/error helpers), `lib/projects.ts` (project DTOs, validation, owner-scoped queries), `app/api/projects/route.ts` (list/create), and `app/api/projects/[projectID]/route.ts` (rename/delete).
- Feature 06 modified `proxy.ts` to return `401 { "error": "Unauthorized" }` for signed-out `/api/*` requests; page routes still redirect to sign-in.
- Feature 06 verification passed: `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js .`, and `npm run build` (compiled in 19.1s; TypeScript 9.9s; both API routes registered as dynamic).
- Authenticated HTTP smoke testing is unavailable without a second Clerk session; the 403 path was verified at the data layer instead.
- `tsx` database smoke test passed: create/list/rename/delete, non-owner rename and delete returned `forbidden`, missing and already-deleted projects returned `not_found`, UUID IDs were generated, `updated_at` advanced on rename, and default/trimmed/invalid name parsing behaved as specified. All temporary rows were deleted.
- HTTP smoke test passed on a production server: unauthenticated `GET`, `POST`, `PATCH`, and `DELETE` to the project routes all returned `401 {"error":"Unauthorized"}`, while `/editor` still returned `307` to `/sign-in`.
- No UI files, mock data, or generated `components/ui/*` files were changed in Feature 06.
- Review fix: project names containing NUL characters (`\u0000`) are now rejected by the shared parser before insert, because PostgreSQL text columns cannot store them; ordinary names and the `Untitled Project` default are unchanged.
- Review fix: corrected the environment-loading note so it only claims automatic loading for the Next.js runtime and `drizzle.config.ts`; standalone scripts must load `.env.local` before importing `lib/db.ts`.
- Open question recorded for per-owner project quotas and paginated/capped `GET /api/projects` results; not implemented because Feature 06 only specifies owner-scoped CRUD.
- Feature 07 added `lib/project-id.ts`, `lib/current-user.ts`, `hooks/use-project-actions.ts`, `components/editor/editor-workspace.tsx`, `app/editor/[projectID]/page.tsx`, and the generated `drizzle/0001_wise_princess_powerful.sql` / `drizzle/0002_slim_tana_nile.sql` migrations.
- Feature 07 modified `db/schema/project.ts`, `lib/projects.ts`, `app/api/projects/route.ts`, `app/editor/page.tsx`, `components/editor/editor-shell.tsx`, `components/editor/project-sidebar.tsx`, and `components/editor/project-dialogs.tsx`.
- Feature 07 removed `lib/mock-projects.ts` and `hooks/use-project-dialogs.ts`; no generated `components/ui/*` files were changed.
- Migration note: the first generated type-change migration failed because it altered the FK column before dropping the constraint. The failed migration artifacts were removed, then two generated migrations were applied: drop the FK and change both columns to `text`, then re-add the FK. `projects.id` and `project_collaborators.project_id` are now `text`; the cascade FK is intact.
- Feature 07 data smoke test passed: slug/Unicode/UUID room-ID validation, duplicate-ID rejection, create/list/rename/delete, case-insensitive shared-project lookup, owner/collaborator/stranger access checks, and forbidden mutations. All temporary rows were deleted.
- Feature 07 verification passed: `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js .`, and `npm run build` (compiled in 26.3s; TypeScript 51s; `/editor/[projectID]` registered).
- Feature 07 HTTP smoke test passed on a production server: unauthenticated `GET`/`POST`/`PATCH`/`DELETE` project requests returned `401`, `/editor` and `/editor/smoke-project-abc123` returned `307` to `/sign-in`, and `/sign-in` returned `200`.
- Feature 07 refinement: room suffixes come from `crypto.getRandomValues` (three bytes rendered as six hex characters) instead of `crypto.randomUUID`, so the create dialog also works outside secure browser contexts. The delete action compares the target project ID with the active workspace ID passed into the hook rather than parsing `usePathname()`. A 500-generation suffix smoke test, `tsc`, ESLint, and the production build passed after the refinement.
- Authenticated browser testing of create/rename/delete was not possible without a Clerk test session; the mutation paths were verified at the data layer and by the production build.
- Instant-navigation fix verified in an authenticated browser session: direct loads and client navigations to the editor workspace (then `[projectID]`, now `[roomId]`) render with no uncached-data Insight. `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass. The separate `pg` SSL-mode warning remains until `DATABASE_URL` is updated.
- Feature 08 added `lib/project-access.ts`, `components/editor/access/denied.tsx`, `components/editor/ai-sidebar.tsx`, and `app/editor/[roomId]/page.tsx`.
- Feature 08 modified `components/editor/editor-navbar.tsx`, `components/editor/editor-shell.tsx`, `components/editor/editor-workspace.tsx`, `components/editor/project-sidebar.tsx`, and `lib/projects.ts`; the old `app/editor/[projectID]` page was renamed to `app/editor/[roomId]`. No generated `components/ui/*` files were changed.
- Feature 08 verification passed: `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js .`, and `npm run build` (route `/editor/[roomId]` registered).
- Feature 08 data smoke test passed: owner access, collaborator access with a mixed-case email, stranger `forbidden`, missing project `not_found`, and invalid room ID `not_found`. The temporary project row was deleted.
- Feature 08 HTTP smoke test passed on a production server: `/editor` and `/editor/smoke-room-abc123` returned `307` to `/sign-in` with a redirect URL, `/sign-in` returned `200`, and `/api/projects` returned `401`.
- Authenticated visual testing of the workspace and `AccessDenied` was unavailable without a Clerk test session; the access paths were verified at the data layer and by the production build.
- The workspace route segment is now `[roomId]`; the project API route remains `app/api/projects/[projectID]`.
- Review fix: closing the AI sidebar from its own close button now returns focus to the navbar AI toggle after the panel is hidden; the sidebar remains non-modal without a focus trap.
- Review fix: `listSharedProjectsForUser` now uses `selectDistinct({ project: projects })`, so case-variant collaborator emails cannot return the same shared project more than once while owner exclusion and case-insensitive matching are preserved.
- Review fix: the Feature 08 spec now documents the configured sign-in URL (`NEXT_PUBLIC_CLERK_SIGN_IN_URL`, fallback `/sign-in`) instead of a hardcoded path. No runtime change was needed: `ClerkProvider`, `clerkMiddleware`, and both server redirect sites already share the full `SIGN_IN_URL`, while public-route matching uses only its pathname.
- Review fix verification passed: `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js .`, and `npm run build` (route `/editor/[roomId]` registered).
- Shared-project dedupe smoke test passed: a project with two case-variant collaborator rows was returned once, two shared projects were both returned, and a project owned by the lookup user was excluded. All temporary rows were deleted.
- Feature 09 command used: `npx shadcn@latest add avatar -y`.
- Feature 09 added `lib/clerk-users.ts`, `lib/collaborators.ts`, `app/api/projects/[projectID]/collaborators/route.ts`, `app/api/projects/[projectID]/collaborators/[collaboratorId]/route.ts`, `hooks/use-share-dialog.ts`, `components/editor/share-dialog.tsx`, and the generated `components/ui/avatar.tsx`.
- Feature 09 modified `components/editor/editor-navbar.tsx`, `components/editor/editor-shell.tsx`, `app/editor/[roomId]/page.tsx`, `lib/project-access.ts`, and `lib/projects.ts`; no existing generated `components/ui/*` file was edited.
- Feature 09 verification passed: `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js .`, and `npm run build` (both collaborator API routes registered as dynamic).
- Feature 09 data smoke test passed: mixed-case invite was normalized, duplicate and owner self-invites returned `already_exists` / `is_owner`, non-owner invite and remove returned `forbidden`, removal returned `not_found` on a repeat, a missing project returned `not_found`, malformed input and collaborator IDs were rejected, and unknown Clerk emails produced email-only DTOs. All temporary rows were deleted.
- Feature 09 HTTP smoke test passed on a production server: unauthenticated `GET`, `POST`, and `DELETE` collaborator requests returned `401`; `/editor` and `/editor/smoke-room-abc123` returned `307` to sign-in; `/sign-in` returned `200`.
- Feature 09 refinement: invite/remove/copy responses are tied to the dialog session, so a response that arrives after closing, reopening, or switching projects cannot mutate fresh state; invite is disabled until the initial collaborator list load completes. The `DELETE` response returns the removed row without a Clerk lookup.
- Review fix: the navbar Share button now has an explicit “Share project” accessible name on mobile; share-dialog load failures render independent recovery that survives email edits and copy-link actions; and a successful invite/remove from an earlier dialog session reloads the list when the dialog is open for the same project. In-flight list reads are canceled before current-session direct updates so a late read cannot overwrite them.
- Review fix verification: TypeScript passed; scoped ESLint on the three changed files passed; `npm run build` passed after moving a OneDrive reparse-point-blocked `.next` directory aside and rebuilding. The repo-wide ESLint run still reports `@typescript-eslint/no-empty-object-type` errors in the untracked `liveblocks.config.ts` from the in-progress Liveblocks setup; that file was left untouched.
- Authenticated visual testing of the share dialog was unavailable without a Clerk test session; the access and mutation paths were verified at the data layer and by the production build.
- Share-dialog reconciliation refactor: extracted the pure `hooks/share-dialog-state.ts` reducer, keyed the share-dialog host by active project, modeled the list as `idle`/`loading`/`ready`/`error` with request IDs, and replaced session-based refetches with authoritative ID-based merges. A reducer scenario script covered stale loads, duplicate invites, remove filtering, stale copy/error feedback, close-during-load, invite-after-load-error, and stale mutation results; TypeScript, scoped ESLint, and `npm run build` passed. The build again hit the OneDrive reparse-point `EPERM` cleanup, so `.next` was moved aside, rebuilt, and the stale directory removed.
- Feature 10 command used: `npm install @liveblocks/node@3.25.2`.
- Feature 10 added `lib/liveblocks.ts`, `lib/cursor-colors.ts`, and `app/api/liveblocks-auth/route.ts`; completed the existing `liveblocks.config.ts`; modified `lib/current-user.ts`, `lib/project-access.ts`, and `.env.example`.
- Feature 10 verification passed: `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js .`, and `npm run build` (route `/api/liveblocks-auth` registered as dynamic).
- Feature 10 Liveblocks smoke test passed against the configured secret: the cursor helper was deterministic, covered all 10 palette colors, the cached client returned the same instance, `getOrCreateRoom` created a private room (`defaultAccesses: []`), `session.authorize()` returned `200` with a token, and the temporary room was deleted.
- Feature 10 data smoke test passed: `userHasProjectAccess` returned true for the owner and a case-insensitive collaborator, false for a stranger, and false for a missing room; the temporary project and collaborator rows were deleted.
- Feature 10 HTTP smoke test passed on a dev server: `/sign-in` returned `200`, unauthenticated `POST /api/liveblocks-auth` returned `401 {"error":"Unauthorized"}`, and `/editor` returned `307` to sign-in. `npm run dev` reported Ready in 4.7s.
- Authenticated HTTP testing of the Liveblocks auth route was unavailable without a Clerk test session; project access and Liveblocks token issuance were verified at the data/SDK layer.
- `LIVEBLOCKS_SECRET_KEY` is server-only and documented in `.env.example`; the local `.env.local` value is not committed. No Liveblocks provider or room UI is wired yet.
