Set the real-time collaboration infrastructure using LiveBlocks

## Configuration 

Configure the `LiveBlocks.config.ts` at the project root. Define:

### Presence

- Cursor position
- `isThinking` boolean

## UserMeta

- User ID
- Display name
- Avatar URL
- Cursor color

## LiveBlocks  Client. 

Create a cached LiveBlocks node client in `lib`.

Add a helper that deterministically maps a user ID to a consistent color from a fixed palette.

## Auth route. 

Create `POST /api/liveblocks-auth`

Use the project ID as the LiveBlocks room ID. 

This route must:

1. require Clerk authentication,

2. verify project access using the existing access helper,

3. ensure the LiveBlocks room exists (create only if needed). 

4. Return a session token with:
    - user name
    - avatar
    - generated cursor color. 

Return `403` for unauthorized project access.

## Check when done
- this api created works
- lazily-Cached LiveBlocks Node Client
- deterministically, map a user ID to one of ten cursor colors via a simple char code hash.
- That requires clerk auth and returns (401 if missing). Reads the `room` from the request body. (Room ID = project ID). Verifies access via the existing `userHasProjectAccess` (403 if denied). Ensures the room exists with `getOrCreateRoom`, (private by default). Returns a session token, name, avatar, and color from clerk + the deterministic color. And the `npm run build` passes clean.
- `npm run dev` passes