Wire the editor home sidebar and dialogs to the real project API.

### Data Fetching 

Editor homepage is server component.

Fetch owned and shared projects server-side using the existing project data helper and pass both lists into the sidebar.

No client-side fetching for initial load.

### `Use Project Actions`

Create a hook in `/hooks` that manages dialog state and project mutations.

**Create**

- Manage create dialog state.
- Manage project name input.
- Generate a short unique suffix.
- Slugify the name to create the project ID.
- Call  `POST api/projects`.
- Navigate to the new workspace.


The project ID is used in URLs and APIs. The Liveblocks room ID is a separate `room_id` stored in PostgreSQL and resolved by the auth route.

**Rename**

- Store target project ID + current name.
- Call `PATCH /api/projects/[id]`.
- Refresh on success.

**Delete**

- Store target project.
- Call `DELETE /api/projects/[id]`.
- Redirect to `/editor` if deleting the active workspace
- otherwise, refresh.

### Wiring

Connect the hook to the sidebar and dialogs.

- Create dialog shows project ID preview.
- Rename dialog pre-fills current name.
- Delete dialog shows project name.

### Check when done

- Side bar uses real project data.
- Create navigates to workspace.
- Rename updates correctly.
- Delete refreshes or redirects correctly.
- `npm run build` passes.