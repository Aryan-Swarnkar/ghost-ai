# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Phase 2 — Editor Shell

## Current Goal

- Feature 02 — Editor chrome: editor navbar, project sidebar, and reusable dialog pattern.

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

## In Progress

- None.

## Next Up

- Feature spec 03 (not yet provided).

## Open Questions

- None.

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
