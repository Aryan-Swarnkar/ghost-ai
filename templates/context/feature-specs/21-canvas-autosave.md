Add autosave and loading for the collaborative canvas so project status persisted before adding AI generation canvas JSON should be stored in Versal blob and the saved blob URL should be stored on the project record.

## What to install `@vercel/blob` 

## implementation.

1. Check the existing project schema.
- Review `db/schema/project.ts` — the project uses Drizzle ORM (not Prisma) and already has a `canvasJsonPath` field.
- add or reuse a field for the canvas blob URL
- keep Drizzle (`db/schema/project.ts`) responsible for metadata only

2. add canvas save/load API routes
 create: `PUT /api/projects/[projectID]/canvas`
 this route should:
- receive the latest canvas JSON
- upload the JSON to versatile blob
- store the returned blob URL on the matching project record (`projects.canvasJsonPath` via Drizzle)

 create `GET /api/projects/[projectID]/canvas`.
 This route should:
- read the project saved blob URL from the project record.
- Fetch the saved canvas JSON from Vercel blob.
- Return the canvas state to the editor.

3. Add an autosave hook in the `/hook`.
- Watch the canvas nodes and edges.
- Debounce saves to avoid excessive writes. Save through the Canvas API route. Check save status. Saving saved error.

4. Load saved canvas state in the editor.
- When the editor loads, check if the LiveBlocks room has any existing nodes or edges.
- If the room is empty and the project has a saved canvas blob URL, fetch and load the saved canvas state.
- If the room is Already has nodes or edges. Skip the load entirely to avoid overwriting active collaboration.

5. Add a small save status indicator in the editor save button.
- Show saving saved or error states.

## Storage pattern

- Drizzle (`db/schema/project.ts`) stores project metadata and the canvas blob URL (`projects.canvasJsonPath`).
- Versal blob stores the actual canvas JSON.
- you add anything else which is required or i missed by first deeply thinking about it 

## Check when done
- everything fits smoothly , check everything behind the scenes , even those object storage or whatever , every single button , like a customer not like an ai just like i described in the spec file i think AGENTS.md file
- `npm run build` passes smoothly