# Current Issues

No open issues.

Resolved 2026-12-09: Social sign-in buttons and UserButton popover actions ("Manage account", "Sign out") rendered dark-on-dark. Root cause was Clerk's `colorNeutral` mapping to `--bg-subtle` (near-black); Clerk derives its `neutralAlpha*` text/border scales from that value. Fixed in `lib/clerk-appearance.ts`.
