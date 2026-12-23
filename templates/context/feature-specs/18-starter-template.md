Have a small starter template library so users can start a canvas from a prebuilt diagram instead of building from scratch.

## Implementation

1. Create `components/editor/starter-templates.ts`.
    Include:
    - a `CanvasTemplate` type
    - a `CANVAS_TEMPLATES` array
    - at least three templates such as microservices, CI/CD pipeline, and event-driven system.

    Each template should include.
    - `id`
    - `name`
    - `description`
    -  nodes 
    - edges.
 
    Use the shared canvas types and existing node color palette. Add small helper function if needed to keep the template readable. 

2. Create `components/editor/starter-templates-model.tsx`.

 The model should:
- open as a dialog.
- Show template cards in a scrollable grid. 
- Show the template name and description.
- Include `onImport` button for each template. Call on import with the selected template and close.

3.  Add a simple diagram preview to each template card.

- Fit the preview to a fixed size viewport.
- Calculate the preview bounds from the template node positions.
- Draw edges as simple lines between node centers.
- Draw nodes using their shape and color data.
- Keep the preview lightweight, no React flow instance needed.

