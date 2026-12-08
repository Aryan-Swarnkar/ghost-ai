Read `Agents.md` before starting.

We are adding the design system and UI primitive components.

Install and configure, `shadcn/ui`.

Add these following shadcn components:

- Button
- Card
- Dialog
- Input
- Tabs
- Textarea
- ScrollArea

Do not modify generated `components/ui/*` files after installation.

Also install `lucide-React`.

Create `lib/utils.ts` with a reusable `cn()` helper for merging tailwind classes.

Ensure all components match the existing dark theme in globals.css.

### Check done when
- All components import without errors.
- `cn()` works properly
- No default light styling appears.
