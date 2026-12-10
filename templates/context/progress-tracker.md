# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Phase 4 — Projects

## Current Goal

- Feature 06 — Project API routes: list, create, rename, and delete are implemented against Drizzle and verified; wiring the editor UI to the API is next.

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

## In Progress

- None — Feature 06 is complete and the editor UI still uses `lib/mock-projects.ts`.

## Next Up

- Wire the editor sidebar and project dialogs to `/api/projects`, then replace `lib/mock-projects.ts` with database-backed data.

## Open Questions

- Should `project_collaborators.email` be normalized (lowercased) on write, or is the unique constraint exact-match only?
- Should `GET /api/projects` paginate or cap results, and should `POST /api/projects` enforce a per-owner project quota? Feature 06 intentionally leaves both unbounded because the spec only requires owner-scoped CRUD; this needs a product decision before the UI depends on the full-list response.

## Architecture Decisions

- shadcn/ui uses CSS variable theming. Its semantic tokens are mapped to the Ghost AI dark palette rather than shadcn's default light/dark themes.
- shadcn is configured with the Base UI implementation (`base-nova`), not the legacy Radix implementation.
- `cn()` is provided by the `cn` package and re-exported from `lib/utils.ts` (requires Node 22+).
- The application is dark-only: dark tokens are applied at `:root`, with the `dark` class present on `<html>` so generated `dark:` variants activate.
- Generated `components/ui/*` files are protected and must not be hand-edited. Add new primitives with `npx shadcn@latest add <name>`.
- Editor chrome state is controlled by the parent screen: `EditorNavbar` receives `isSidebarOpen` / `onToggleSidebar`, and `ProjectSidebar` receives `isOpen` / `onClose`.
- The editor navbar is a fixed 3.5rem bar; the project sidebar is fixed below it and slides with transforms, so opening it never reflows the canvas.
- Feature UI uses the Tailwind token utilities exposed in `globals.css`: `bg-page`, `bg-surface`, `bg-elevated`, `bg-subtle`, `border-line`, `border-line-subtle`, `text-copy`, `text-copy-secondary`, `text-copy-muted`, `text-copy-faint`, `bg-brand`, `text-brand`, `bg-ai`, and `text-ai-text`.
- The reusable dialog pattern wraps the generated shadcn Dialog primitives instead of modifying `components/ui/dialog.tsx`.
- Clerk middleware performs early signed-out redirects for page routes and returns `401` JSON for signed-out `/api/*` requests, while protected server resources also verify `auth()`. `createRouteMatcher` is not used because it is deprecated in `@clerk/nextjs` 7.
- Sign-in and sign-up destinations are read from the standard `NEXT_PUBLIC_CLERK_SIGN_IN_URL` and `NEXT_PUBLIC_CLERK_SIGN_UP_URL` variables with `/sign-in` and `/sign-up` fallbacks. Relative paths and absolute URLs are supported: the full value is shared with `ClerkProvider`, `clerkMiddleware`, and redirects, while only its pathname is used for public-route matching.
- Clerk uses the `dark` theme from `@clerk/ui/themes`; appearance variables map to Ghost AI CSS tokens rather than literal colors.
- Clerk's `colorNeutral` and `colorBorder` are contrast-role variables, not surface tokens: Clerk generates its `neutralAlpha*` text/icon/hover scales from `colorNeutral` and its `borderAlpha*` scales from `colorBorder`. On this dark-only theme both must map to light Ghost AI text tokens, otherwise outline buttons and ghost actions render dark-on-dark.
- Auth screens live in `app/(auth)` with a two-panel desktop layout and a form-only mobile layout.
- `/editor` currently renders the editor chrome shell; canvas content is added by the later canvas feature.
- The editor UI still uses `lib/mock-projects.ts` as its project source; it exposes an `owner` / `collaborator` access field so the sidebar can hide manage actions for shared projects. The `/api/projects` routes now exist but are not wired to the UI yet.
- Project dialog state, form state, and loading state live in `hooks/use-project-dialogs.ts`. Submitting closes and resets the dialog without mutating the mock list until the UI is wired to the projects API.
- `EditorShell` owns the sidebar open state and the project dialogs; `ProjectSidebar` receives projects and action callbacks as props. Owner-only checks in the sidebar are presentation only; the project API enforces ownership at every mutation boundary.
- Sidebar project actions use the Base UI `dropdown-menu` primitive generated by shadcn. Existing generated `components/ui/*` files were not edited.
- The mobile sidebar scrim is below the `md` breakpoint and closes the sidebar on outside tap. The desktop sidebar remains a floating overlay without a scrim.
- Drizzle is the ORM: schemas live in `db/schema`, the cached `pg` pool and client in `lib/db.ts`, and generated SQL migrations in `drizzle/`. Migrations are generated with `npm run db:generate` and applied with `npm run db:migrate`; `db:studio` opens Drizzle Studio.
- Drizzle uses snake_case database identifiers and camelCase TypeScript keys. `updated_at` is maintained by Drizzle's `$onUpdate` on ORM updates; raw SQL updates must set it explicitly or use a database trigger.
- The Next.js runtime automatically loads `.env.local` first, then `.env`; `drizzle.config.ts` explicitly loads the same files for drizzle-kit commands. Standalone scripts must load the environment before importing `lib/db.ts`, because the `pg` pool reads `DATABASE_URL` at module evaluation.
- The database remains the existing Prisma Postgres instance; only the ORM changed. The `ppg` schema is Prisma Postgres platform internals and must not be dropped.
- Project API routes are owner-scoped: `GET /api/projects` lists only projects whose `owner_id` matches the authenticated Clerk user ID. Shared/collaborator listing is deferred until the collaborator flow is built.
- Clerk's `auth.protect()` returns `404` for signed-out non-document requests, so API routes call `auth()` and return `401` explicitly. The proxy handles the same `401` for signed-out `/api/*` requests before a handler runs.
- Project mutations validate the request body and UUID first (`400`), return `404` for unknown projects, and `403` when the project exists but belongs to another user. Both checks happen before any write.
- API responses use `{ project }`, `{ projects }`, or `{ error }` shapes. Project DTOs expose the UUID, name, description, status, canvas path, and ISO timestamps, but not `ownerId`.
- `POST /api/projects` defaults an absent or `null` name to `Untitled Project`; explicit whitespace-only names are rejected. IDs come from the schema's `uuid().defaultRandom()` strategy; no sequential IDs are generated by the API.
- Project API routes are dynamic because `auth()` reads request state; no route caching or `dynamic` config is used under Cache Components.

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
