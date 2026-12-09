## Goal

Build the `/editor` Home screen and add project dialogues/sidebar actions. No API calls or persistence yet.

## Editor Home

Reuse the existing editor layout. Do not modify the navbar or sidebar behavior.

In the center of the page, add:

- heading: `Create a project or open an existing one`
- description: `Start a new architecture workspace, or choose a project from the sidebar.`
- `New Project` button with a `Plus` icon

Keep the layout minimal. Do not wrap this content in cards.

Clicking `New Project` should open the Create Project dialog.
## Dialogs

### Create Project

- project name input
- Live Slug preview based on the name.
- preview updates as the user types.

### Rename Project

- prefilled project Name Input.
- current project name shown in the description.
- input auto=focuses
- Enter submits

### Delete Project

- destructive confirmation only.
- no input
- Confirm button uses destructive styling.

## Sidebar

Add Project Item Actions:

- rename
- delete

Show actions only for owned projects

Hide actions for shared/collaborator projects.

on mobile:
-  Tapping outside the sidebar closes it.
-  add a backdrop scrim

## Implementation

Create a dedicated hook to manage:

- dialog state
- form state
- loading state

Wire:

- Editor Home `New Project` -> Create Dialogue.
-  Sidebar create -> create dialogue.
- Sidebar rename -> rename dialog. 
- Sidebar delete -> delete dialog.

Use mock Project Data only, do not add API calls or persistence.

## Check when done

- sidebar actions are wired
- slug preview works
- no typescript errors
- no lint errors