# Code Standards

## General

- Keep modules small and single-purpose
- Fix root causes, do not layer workarounds
- Do not mix unrelated concerns in one
  component or route
- Respect the System Boundaries defined in architecture-context.md.

## TypeScript

- Strict mode is required throughout the project
- Avoid any — use explicit interfaces or narrowly
  scoped types
- Validate unknown external input at system
  boundaries before trusting it
- Use Interface for Object Contracts.

## Next.js

- Default to server components
- Add use client only when browser
  interactivity requires it
- Keep route handlers focused on a
  single responsibility
- Long running work belongs in background tasks, not in request handlers.

## Styling

- Use CSS custom property tokens — no
  hardcoded hex values
- Reference tokens through their tailwind utility names: bg-page, bg-surface, bg-elevated, bg-subtle, text-copy, text-copy-secondary, text-copy-muted, text-copy-faint, bg-brand, text-brand, bg-ai, text-ai-text, border-line, border-line-subtle, etc.
- Maintain the border radius scale: rounded-xl for small elements, rounded-2xl for cards, rounded-3xl for models.

## API Routes

- Validate and parse request input before
  any logic runs
- Enforce auth and ownership before any mutation
- Return consistent, predictable response shapes
- Keep route handlers thin, push complexity into shared modules or background tasks.

## Data and Storage

- Project metadata and relationships belong in PostgreSQL via Drizzle.
- Canvas snapshots and generated specs belong in Vercel Blob: Drizzle stores only the blob URL reference.
- Do not store large generated content directly in the database.
- Task run records are first-class relational data, treat ownership and run ID's as verified before any token issuance.

## File Organization

- `db/schema/` — Drizzle table definitions, relations, and inferred types.
- `lib/` — Shared infrastructure: Drizzle client, Auth Helpers, utilities.
- `drizzle/` — Generated SQL migrations; never edit by hand, regenerate with `db:generate`.
- `src/trigger/` — All durable background tasks and AI workflows.
- `components/` —  UI composition only, no business logic.
- `app/api/` —  Route handlers for auth, triggering, and persistence.
-  Name files after the responsibility they contain, not the technology.
