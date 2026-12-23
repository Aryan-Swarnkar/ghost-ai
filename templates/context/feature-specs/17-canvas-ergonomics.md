Add a floating control bar for zoom and undo/redo. Then wire the same actions to keyboard shortcuts.

## Implementation

1. Add a pill-shaped control bar at the bottom-left of the canvas.

 It should sit above the time shape panel and include two groups:
- zoom controls: zoom out, fit view, zoom in
- history controls: undo, redo.
 
 Separate the two groups with a thin divider.

2. Wire the zoom controls to the React flow instance
- zoom in
- zoom out
- fit view.
- Use a short animation so the movement becomes smooth.

3. Wire undo and redo to Liveblocks history.

- Use the existing Liveblocks undo/redo hooks.
- Disable undo when there is nothing to undo.
- Disable redo when there is nothing to redo.
- Keep disabled buttons visually dimmed.

4. Create a `UseKeyboardShortcuts` hook in `hooks/`.

 The hook should:
 - react to the React Flow instance.
 - Receive undo and redo handlers.
 - Listen for keyboard shortcuts on `window`.
 - Ignore shortcuts while typing in inputs text area or disable or editable text fields.

5. Support these shortcuts:

 - `+` or `=` to zoom in
 - `-` to zoom out
 - `Cmd/Ctrl + Z` to undo
 - `Cmd/Ctrl + Shift + Z` to redo
 - `Cmd/Ctrl + Y` to redo.

6. Remove the minimap at the bottom right.
 
 ## Scope limits

 - don't change the shape panel
 - don't change node or edge rendering
 - don't add extra canvas controls.
 - Don't change the existing collaborative state setup.
 
 ## Check when done.

 - Control bar is added to the canvas.
 - Zoom activity uses the React Flow instance.
 - Undo and redo use LiveBlocks history.
 - Keyboard shortcuts are handled in `hooks/useKeyboardShortcuts`. 
 - Shortcut handling skips editable fields.
 - `npm run build` passes.