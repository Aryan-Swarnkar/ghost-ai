Set the real-time collaboration infrastructure using LiveBlocks

## Configuration 

Configure the `liveblocks.config.ts` at the project root. Define:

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

Send the project ID in the request body as `{ "projectId": "..." }`. Do not use the project ID as the Liveblocks room ID; resolve the project's `room_id` from PostgreSQL.

This route must:

1. require Clerk authentication,

2. verify project access using the shared membership helper,

3. return a room-scoped Liveblocks access token after verification with:
    - the project's `room_id` and `["*:write"]` permission,
    - user name,
    - avatar,
    - generated cursor color. 

Return `403` for unauthorized or unknown project access. Do not create or modify Liveblocks rooms or per-user `usersAccesses` permissions; membership is re-checked in PostgreSQL on every token request. Removing a collaborator deletes the database row and broadcasts a best-effort `ACCESS_CHANGED` room event so clients can revalidate; tokens already issued remain valid until they expire.

## Check when done
- this api created works
- lazily-Cached LiveBlocks Node Client
- deterministically, map a user ID to one of ten cursor colors via a simple char code hash.
- That requires clerk auth and returns (401 if missing). Reads `projectId` from the request body and resolves the project's `room_id`; unknown or unauthorized projects return 403. Returns a room-scoped access token via `prepareSession()` with name, avatar, and color from Clerk plus the deterministic color. No room creation or `usersAccesses` writes. And the `npm run build` passes clean.
- `npm run dev` passes