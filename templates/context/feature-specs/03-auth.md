Clerk is already installed and connected. Wire it into the Next.js app: provider, auth pages, redirects, route protection and user menu.

## Design

Use Clerk's Dark Theme from `@clerk/ui/themes` as the base.

Override Clerk appearance variables using the app's existing CSS variables do not hardcore colors.

## Sign-in and sign-up pages

- Large screens: simple two panel layout.
- Left: compact logo, tagline, short text-only, feature list.
- Right: Centred Clerk form.
- Small screens: form only.
- no gradients
- No oversized hero sections.
- no feature cards
- no scroll-heavy layouts

Keep the layout minimal and professional.

## Implementation

Wrap the root layout with `ClerkProvider` using Clerk's Dark Theme.

Create sign in and sign up pages using Clerk components.

Use `proxy.ts` at the project root, not `middleware.ts`.

Define public routes using the existing sign in and sign up env vars. Protect everything else by default.

Update `/`:

- Authenticated users redirect to `/editor`.
- Unauthenticated users redirect to `/sign-in`.

Add Clark's Built in `UserButton` to the Editor Navbar right section for profile settings and logout.

Keep Clerk's default user menu and profile flows intact, do not rebuild or heavily customize Clerk internals.

Use existing clerk env vars, do not rename or invent new ones.

## Dependencies

install: @clerk/ui.

## Check when done

- `proxy.ts` exists at the root.
-  All routes are protected except public auth paths.
-  Auth pages use CSS variables with no hardcoded colors.
-  `ClerkProvider` wraps the root layout.
- `npm run build` passes