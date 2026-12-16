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

2. verify project access using the shared membership helper inside a project-locked transaction,

3. ensure the private LiveBlocks room exists and grant that user's `usersAccesses` write permission,

4. return an ID token after commit with:
    - user name
    - avatar
    - generated cursor color. 

Return `403` for unauthorized or unknown project access. Room permissions are checked by LiveBlocks when clients connect; collaborator removal clears the removed user's room access and broadcasts `USER_REMOVED`.

## Check when done
- this api created works
- lazily-Cached LiveBlocks Node Client
- deterministically, map a user ID to one of ten cursor colors via a simple char code hash.
- That requires clerk auth and returns (401 if missing). Reads the `room` from the request body. (Room ID = project ID). Verifies access via the shared membership helper inside a locked transaction (403 if denied). Ensures the private room exists and grants the user's `usersAccesses` permission with `upsertRoom`. Returns an ID token via `identifyUser` with name, avatar, and color from clerk + the deterministic color. And the `npm run build` passes clean.
- `npm run dev` passes