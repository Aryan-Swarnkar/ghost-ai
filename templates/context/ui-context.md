# UI Context

## Theme

Dark only.
No light mode. The design language is a dark technical
workspace — near-black backgrounds, layered surfaces,
and vivid accent colors for interactive elements.

## Colors

[Define your color tokens as CSS custom properties.
All components must use these tokens — no hardcoded
hex values.]

| Role            | CSS Variable           | Hex / Value            |
| --------------- | ---------------------- | ---------------------- |
| Page background | `--bg-base`            | `#080809`              |
| Surface         | `--bg-surface`         | `#111114`              |
| Elevated surface | `--bg-elevated`       | `#18181c`              |
| Subtle surface  | `--bg-subtle`          | `#1e1e23`              |
| Default border  | `--border-default`     | `#2a2a30`              |
| Subtle border   | `--border-subtle`      | `#3a3a42`              |
| Primary text    | `--text-primary`       | `#f0f0f4`              |
| Secondary text  | `--text-secondary`     | `#c0c0cc`              |
| Muted text      | `--text-muted`         | `#808090`              |
| Faint text      | `--text-faint`         | `#505060`              |
| Brand accent    | `--accent-primary`     | `#00c8d4` (cyan)       |
| Brand dim       | `--accent-primary-dim` | `rgba(0, 200, 212, 0.12)` |
| AI accent       | `--accent-ai`          | `#6457f9` (indigo-purple) |
| AI text         | `--accent-ai-text`     | `#8b82ff`              |
| Error           | `--state-error`        | `#ff4d4f`              |
| Success         | `--state-success`      | `#34d399`              |
| Warning         | `--state-warning`      | `#fbbf24`              |

## Typography

| Role      | Font              | Variable      |
| --------- | ----------------- | ------------- |
| UI text   | Geist Sans | `--font-sans` |
| Code/mono | Geist Mono | `--font-mono` |

## Border Radius

| Context           | Class            |
| ----------------- | ---------------- |
| Inline / small UI | `rounded-[size]` |
| Cards / panels    | `rounded-[size]` |
| Modals / overlays | `rounded-[size]` |

## Component Library

shadcn/ui on top of Tailwind. Components live
in components/ui/. Use the CLI to add new components
rather than writing from scratch.

## Layout Patterns

- Editor: full-viewport canvas framed by a fixed top navbar and
  floating side panels that overlay the canvas
- Sidebars: fixed width, border separator, slide in/out without
  reflowing the canvas
- Modals: centered overlay with backdrop blur
- Navbar: top bar with bottom border
- Auth: two-panel desktop layout with a compact product intro and a
  centered Clerk form; mobile shows only the form
- Editor home: centered heading, description, and a single primary action
  on an otherwise empty canvas

## Icons

Lucide React. Stroke-based icons only. Sizes:
h-4 w-4 for inline, h-5 w-5 for buttons.

