# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Phase 1 — Design System

## Current Goal

- Feature 01 is complete. The next implementation unit is pending a feature spec.

## Completed

- Next.js boilerplate cleanup: Tailwind-only `globals.css`, minimal centered Ghost AI page, unused public SVGs removed.
- Feature 01 — Design System:
  - Initialized shadcn/ui with the Base UI `base-nova` style, RSC, TypeScript, and lucide icons.
  - Added Button, Card, Dialog, Input, Tabs, Textarea, and ScrollArea.
  - Installed `lucide-react` and the `cn` class-merging package.
  - Created `lib/utils.ts` exporting `cn`.
  - Added the dark-only Ghost AI theme in `app/globals.css` and enabled the `dark` class in `app/layout.tsx`.

## In Progress

- None yet.

## Next Up

- Feature spec 02 (not yet provided).

## Open Questions

- `AGENTS.md` references `context/*`, but the context documents currently live in `templates/context/*`. Should they be copied to `context/`?
- `code-standards.md` references utility names (`bg-base`, `border-service-border`) that do not map cleanly to the token names in `ui-context.md`. Standardize before building feature UI.

## Architecture Decisions

- shadcn/ui uses CSS variable theming. Its semantic tokens are mapped to the Ghost AI dark palette rather than shadcn's default light/dark themes.
- shadcn is configured with the Base UI implementation (`base-nova`), not the legacy Radix implementation.
- `cn()` is provided by the `cn` package and re-exported from `lib/utils.ts` (requires Node 22+).
- The application is dark-only: dark tokens are applied at `:root`, with the `dark` class present on `<html>` so generated `dark:` variants activate.
- Generated `components/ui/*` files are protected and must not be hand-edited. Add new primitives with `npx shadcn@latest add <name>`.

## Session Notes

- Commands used:
  - `npx shadcn@latest init -d -y --no-monorepo --no-rtl`
  - `npx shadcn@latest add button card dialog input tabs textarea scroll-area -y`
- Dark theme maps `ui-context.md` tokens to shadcn semantics: page `#080809`, card `#111114`, popover `#18181c`, accent cyan `#00c8d4`, AI indigo `#6457f9`.
- Geist Sans/Mono are mapped to `--font-sans` / `--font-mono`; `--radius` is `0.75rem`.
- Verification passed: `npm run build`, all seven component modules imported, `cn("p-2", "p-4")` returned `p-4`, and the compiled CSS contains no light shadcn theme values.
