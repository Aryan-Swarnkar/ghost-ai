Database schema is ready. Build the backend project API routes only.

## Routes

Create REST endpoints for:

- `GET /api/projects` List Current Users projects
- `POST /api/projects`, create project
- `PATCH /api/projects/[projectID]`, rename project
- `DELETE /api/projects/[projectID]`, delete project

## Rules

Use the authenticated clerk user ID as `ownerID`.

when creating:

- Default missing project name to `Untitled Project`.
- Use the schema's existing ID strategy. Do not add sequential IDs.

Security:

-  Unauthenticated requests return `401`.
-  Only the project owner can rename or delete.
-  Non-owner mutations return `403`.

Keep this backend only. Do not wire the UI yet.

## Check when done

- routes exist for list/create/rename/delete
- Owner checks are enforced for rename/delete.
- `401` And `403` responses are handled correctly.
- `npm run build` passes