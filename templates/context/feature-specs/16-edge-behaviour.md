Replace the default canvas edges with custom edges that feel easier to follow, easier to click, and support inline labels.

## Implementation

1. Add connection handles to every node.

- Place handles on the top, right, bottom, and left sides.
- Users should be able to connect from any handle to any other handle.
- Keep the handles subtle: small white dots with a dark border.
- Hide them by default and fade them in when hovering the node.

2. Add a default style for new edges.
- Use a light stroke with rounded ends.
- Add an arrowhead at the end of each edge.
- Make new connections use the custom canvas edge renderer.

3. Create the custom edge renderer.

- Use clean right-angle routing.
- Keep edges slightly dimmed at rest.
- Brighten edges when hovered or selected.
- Make edges easier to hover and click without increasing the visible line thickness.

4. Add inline edge label editing.

- double-click an edge to edit its label.
- Use React Flow's `EdgeLabelRenderer` and the path midpoint coordinates from `getSmoothStepPath` to position the label.
- Do not calculate midpoint position manually.

## Check when done
- everything works perfectly end to end and no piece is broken.
- `npm run build` passes smoothly