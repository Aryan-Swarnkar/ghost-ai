We need the base chrome components that frame every editor screen, the top navbar and the left sidebar shell. These will be reused and extended in every chapter that follows.

### Editor Navbar

Create `components/editor/editor-navbar.tsx`

Requirements:

- fixed-height top navbar
- Left, center, and right sections.
-   Use `panelLeftopen`, `panelLeftclose` icons based on sidebar state.
- Right section stays empty for now.
- Dark background with subtle bottom border.

### Project sidebar

Create `components/editor/project-sidebar.tsx`

Requirements:

- Sidebar should float above the editor canvas.
- Opening it should not push page content.
-   Slides in from the left.
- Accepts isOpen prop.
- Header with Projects, Title + Close button.
- shadcn `Tabs`:
    - My Projects
    - Shared
- Both tabs show empty placeholder state.
- Full width `New project` button at the bottom with `plus` icon.

### Dialog Pattern

Use the existing color tokens from `globals.css` for dialogue styling.

Support:

- title
- description
- footer actions

Do not build actual dialogues yet.

### Check when done

- New components compile without typescript errors.
- no lint errors
- Dialog pattern is ready for future use.
