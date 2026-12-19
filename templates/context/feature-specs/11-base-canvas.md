Replace the canvas placeholder with LiveBlocks-backed React Flow canvas

## Implementation.

1. Keep the workspace page server-side.

2. Create a client-side editor/canvas wrapper that sets up the LiveBlocks room. 

    It should include: 
    - `LiveBlocksProvider` using `/api/LiveBlocks-auth` 
    - `RoomProvider` using the current room ID.
    - initial presence with `cursor: null`.
    - `ClientSideSuspense` with a simple loading state
    - an error fallback for LiveBlocks connection issues
3. Write React flow to LiveBlocks state.
    - Use `useLiveblocksFlow`.
    - Enable suspense.
    - Start with empty nodes and edges.
    - Pass the synced nodes, edges, and change handlers into `ReactFlow`.

4. Add shared canvas types in `types/canvas.ts`.

    Node sata should support :
    - label
    - color
    - shape

    Also define the custom node and edge types:
    - `canvasNode`
    - `canvasEdge`

5. Render the basic canvas.
    Include:
    - loose connection behavior
    - `fitView`
    - `MiniMap`
    - dot-pattern background

## Scope limits
- Don't add controls yet
- Don't add custom node or edge rendering yet
- Don't add persistence logic
- Don't add AI behavior
- Keep this focused on the collaborative canvas foundation.

## Check when done

- Client canvas wrapper sets up the Liveblocks room
- React Flow uses LiveBlocks-synced the nodes and edges
- Shared canvas types, exist in `types/canvas.ts`.
- `npm run build` passes.