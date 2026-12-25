Complete the existing AI sidebar placeholder and turn it into a proper floating chat sidebar component. The sidebar already exists, so keep the current floating placement and smooth slide-in behavior from the right side. This unit is focused on building out the sidebar UI inside it.

## Implementation.

1. Separate the AI sidebar into its own component.
- Keep the open/close state control by the parent.
- Preserve the existing slide animation, floating position, border, background, and shadow styling.
- Use sidebar surface styles like `bg-base/95`, `border-surface-border`, and the current shadow treatment.

2. Add the sidebar header
- title: `AI Workspace`
- subtitle: `Collaborate with Ghost AI`
- small bot title
- close button aligned to the right
- use `text-primary-text` for the title
- use `text-muted-text` for the subtitle

3. add a tabbed layout with two tabs
 Use shadcn `Tabs`:
- `AI Architect`
- `Specs`.
- Active tab should be should use the accent styling like `bg-accent` and `text-accent`.
- Inactive tab text should stay muted with `text-muted-text`.

4. Build the AI Architect tab.

Use shared CN components where they fit, especially `Button` and `Textarea`
- scrollable chat area
- empty state with bot icon, short description, and starter prompt chips.
- Starter chips:
    - `Design an e-commerce backend`.
    - `Create a chat app architecture`.
    - `Build a CI/CD pipeline`.
- Style starter chips as soft pills using `bg-subtle` and `text-accent-text`.
- User messages should be right-aligned with `bg-brand-dim border-brand/50 border-2 text-copy-primary`.
- Assistant messages should be left-aligned with `bg-elevated border border-surface-border text-accent-text`.
- Input area with an auto-resizing text area, around 72px minimum height and 160px max height.
- Send button should use `bg-accent text-white`.
- `Enter` submits `Shift+Enter` adds a new line.

5. Build the spec step.
- Show a `Generated Spec` button using `bg-accent text-white`.
- Show a demo spec card for now.
- Style the card with `bg-elevated` and `border-surface-border`.
- Include a file spec icon, title, short snippet, and disable download action.

6. Use the existing project color tokens.
     Check `globals.css`, `ui-context.md` or the tailwind mapping before adding direct color values. Avoid inventing new colors if a matching token already exists.

## Scope limits.

- Don't rebuild the existing sidebar open/close behavior.
- Don't add backend logic.
- Don't add Liveblocks or AI generation logic yet.
- Keep this focused on the sidebar UI structure.

## Check when done
- no piece breaks, and everything exactly works as specified
- `npm run build` passes smoothly