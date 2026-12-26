Add autosave and loading for the collaborative canvas so project status persisted before adding AI generation canvas JSON should be stored in Versal blob and the saved blob URL should be stored on the whatever we have used Prisma or Dribble project record.

## What to install `@vercel/blob` 

## implementation.

1. Check the existing project schema.
- Review `prisma/model/project.prisma` but i remember we have used dribble instead of this prisma or something like that
- add or reuse a field for the canvas blob URL
- keep whatever we have used prisma/dribble responsible for metadata only

2. add canvas save/load API routes
 create: `PUT /api/projects/[projectID]/canvas`
 this route should:
- receive the latest canvas JSON
- upload the JSON to versatile blob
- store the returned blob URL on the matching Whatever we have used Prisma/Dribble project record

 create `GET /api/projects/[projectID]/canvas`.
 This route should:
- read the project saved blob URL from whatever we have used Prisma/Dribble.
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

- Prisma or whatever we have used (Dribble) stores project metadata and the canvas blob URL.
- Versal blob stores the actual canvas JSON.
- you add anything else which is required or i missed by first deeply thinking about it 

## Check when done
- everything fits smoothly , check everything behind the scenes , even those object storage or whatever , every single button , like a customer not like an ai just like i described in the spec file i think AGENTS.md file
- `npm run build` passes smoothly