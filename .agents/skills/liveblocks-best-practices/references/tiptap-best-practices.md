---
title: "Tiptap best practices"
---

# Tiptap best practices

## Always include StarterKit or Doc, Paragraph & Text extensions

The Tiptap
[StarterKit](https://tiptap.dev/docs/editor/extensions/functionality/starterkit)
extension is **required** for Tiptap to function properly. It provides essential
node types that every Tiptap editor needs, specifically the `Doc` and
`Paragraph` nodes. Alternatively you can include only the
[Doc](https://tiptap.dev/docs/editor/extensions/nodes/document),
[Paragraph](https://tiptap.dev/docs/editor/extensions/nodes/paragraph), and
[Text](https://tiptap.dev/docs/editor/extensions/nodes/text) extensions. The
`Text` extension is required to store text nodes.

### Why StarterKit is required

Tiptap documents must have a root `Doc` node and at least one `Paragraph` node
to maintain a valid document structure. Text content is stored in `Text` nodes,
which StarterKit includes. Without these core nodes, the editor will not work
correctly and synchronization will fail.

```tsx
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

const editor = useEditor({
  extensions: [
    // +++
    StarterKit.configure({
      // Required, Liveblocks extension handles its own history
      undoRedo: false,
    }),
    // +++
    // Add other extensions here
  ],
});
```

<Banner>

`undoRedo` used to be called `history` in Tiptap v2.

</Banner>

### What StarterKit includes

In addition to the required `Doc` and `Paragraph` nodes, StarterKit also
includes commonly used extensions like:

- Text formatting (Bold, Italic, Strike, Code)
- Plain text nodes (`Text`)
- Block types (Heading, Blockquote, CodeBlock, BulletList, OrderedList,
  ListItem)
- Horizontal rule and hard break
- History (undo/redo) (This must be disabled to work with Liveblocks)

If you need more control over which extensions are included, you can configure
StarterKit to disable specific extensions:

```tsx
const editor = useEditor({
  extensions: [
    StarterKit.configure({
      // Disable extensions you don't need
      // +++
      heading: false,
      blockquote: false,
      // +++
      // Required, Liveblocks extension handles its own history
      undoRedo: false,
    }),
  ],
});
```

However, you should **never disable** the `doc` or `paragraph` options, as these
are required for the editor to function.

## Disable server-side rendering with immediatelyRender: false

When using Tiptap with server-side rendering (SSR) frameworks like Next.js, you
should _always_ set `immediatelyRender: false` in your `useEditor` hook. Tiptap
should never be rendered on the server.

### Why disable server-side rendering?

Tiptap is a client-side editor that relies on browser APIs and the DOM. When
rendered on the server, it can cause:

- Hydration mismatches between server and client
- Errors related to missing browser APIs

### How to disable server-side rendering

Set `immediatelyRender: false` in your `useEditor` configuration:

```tsx
// ✅ CORRECT: Disable server-side rendering for Next.js and other SSR frameworks
import { EditorContent, useEditor } from "@tiptap/react";
import { useLiveblocksExtension } from "@liveblocks/react-tiptap";
import StarterKit from "@tiptap/starter-kit";

function Editor() {
  const liveblocks = useLiveblocksExtension();

  const editor = useEditor({
    // Required for SSR frameworks like Next.js
    // +++
    immediatelyRender: false,
    // +++
    extensions: [
      StarterKit.configure({
        // Required, Liveblocks extension handles its own history
        undoRedo: false,
      }),
      liveblocks,
    ],
  });

  return <EditorContent editor={editor} />;
}
```

This ensures that Tiptap is only rendered on the client side, avoiding any
server-side rendering issues.

<Banner title="Required for Next.js" type="warning">

If you're using Next.js (App Router or Pages Router) or any other SSR framework,
**always set `immediatelyRender: false`**. Failing to do so will cause hydration
errors and other unexpected behavior.

</Banner>

## Enable content validation

Tiptap has a schema that defines the structure of your document. By default,
Tiptap does **not validate content** against this schema. When invalid content
is present, it will **silently break synchronization** without any error
messages.

This can happen when:

- Extensions are added or removed from the editor
- The schema changes between different versions of your application
- Users collaborate on documents with different editor configurations

### How to enable content validation

If you use Tiptap's collaboration extension, checking invalid collaborative
content requires `@tiptap/extension-collaboration` **3.33.0 or newer** together
with `@tiptap/y-tiptap` **3.2.0 or newer**. Older versions do not report invalid
shared content through `onContentError`, and may modify or delete content that
does not match the editor schema. The Liveblocks example below uses
`useLiveblocksExtension()`, which includes its own collaboration integration;
you do not need to install `@tiptap/extension-collaboration` separately.

Always enable content validation by setting `enableContentCheck: true` and
implementing an `onContentError` handler:

```tsx
import { EditorContent, useEditor } from "@tiptap/react";
import { useLiveblocksExtension } from "@liveblocks/react-tiptap";
import StarterKit from "@tiptap/starter-kit";

function Editor() {
  const liveblocks = useLiveblocksExtension();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Required, Liveblocks extension handles its own history
        undoRedo: false,
      }),
      liveblocks,
    ],
    // +++
    enableContentCheck: true,
    onContentError: ({ editor, error, disableCollaboration }) => {
      // Stop this client from syncing its local Yjs document. This affects any
      // editors sharing this client's Yjs document, but does not lock or roll
      // back the room for other collaborators.
      disableCollaboration();

      // Make this editor instance read-only to prevent further local edits
      editor.setEditable(false, false);

      // Log the error for debugging
      console.error("Content validation error:", error);

      // Notify the user that there's an issue
      alert(
        "There was an error loading this document. The content may be incompatible with the current editor version. This editor has been made read-only; other collaborators may still be able to edit."
      );
    },
    // +++
  });

  return <EditorContent editor={editor} />;
}
```

`disableCollaboration()` is only meaningful for collaboration-enabled editors.
In the Liveblocks collaboration integration it disables collaboration and
destroys the client-side Yjs document, stopping this client's sync and
affecting any other editor instances sharing that Yjs document. It does not
delete or repair the room's shared server content, and it does not make other
collaborators' editors read-only. `editor.setEditable(false, false)` also only
affects this editor instance.

On supported versions, this handler ensures that:

- Invalid collaborative content is detected and reported through `contentError`
  instead of being deleted from the shared document
- This client's collaboration sync is stopped to prevent sending invalid changes
- This editor instance is made read-only to prevent further local edits
- The issue is logged for debugging
- The user is notified of the problem

This is client-side detection and containment, not a guarantee against data loss
or a substitute for server-side validation, backups, or schema migration
testing.

## Use initialContent instead of content

When setting default content for your Tiptap editor, always use
[`initialContent`](/docs/api-reference/liveblocks-react-tiptap#Setting-initial-content)
on
[`useLiveblocksExtension`](/docs/api-reference/liveblocks-react-tiptap#useLiveblocksExtension)
instead of `content` on `useEditor`. Using `content` will cause the content to
be appended to the document every time the page loads or the component
re-renders.

### The problem with content

The `content` option in Tiptap sets the editor content every time the editor is
initialized. When using Liveblocks, this means the content will be **added** to
the existing document rather than replacing it, causing duplication:

```tsx
// ❌ AVOID: This will duplicate content on every page load
const editor = useEditor({
  extensions: [
    StarterKit.configure({
      // Required, Liveblocks extension handles its own history
      undoRedo: false,
    }),
    liveblocks,
  ],
  // ❌ This text will be added to the document every time the editor is loaded
  // +++
  content: "<p>Default text</p>",
  // +++
});
```

### Use initialContent instead

The `initialContent` option sets a flag internally and only sets the content the
**very first time** the document is empty. This prevents duplication:

```tsx
// ✅ CORRECT: This only sets content once
import { EditorContent, useEditor } from "@tiptap/react";
import { useLiveblocksExtension } from "@liveblocks/react-tiptap";
import StarterKit from "@tiptap/starter-kit";

function Editor() {
  const liveblocks = useLiveblocksExtension({
    // ✅ This text is only set the first time the room is used
    // +++
    initialContent: "<p>Default text</p>",
    // +++
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        // Required, Liveblocks extension handles its own history
        undoRedo: false,
      }),
      liveblocks,
    ],
  });

  return <EditorContent editor={editor} />;
}
```

`initialContent` also works with the `field` option. It applies only when that
field has never been edited, so initialize each field through the extension
rather than adding content manually whenever a document looks empty.

## Support multiple editors with the field option

If you want to display multiple Tiptap editors on the same page, use the
[`field`](/docs/api-reference/liveblocks-react-tiptap#Multiple-editors) option
with a unique identifier for each editor. This ensures that each editor
synchronizes to its own section of the Yjs document.

```tsx
import { EditorContent, useEditor } from "@tiptap/react";
import { useLiveblocksExtension } from "@liveblocks/react-tiptap";
import StarterKit from "@tiptap/starter-kit";

function EditorOne() {
  const liveblocks = useLiveblocksExtension({
    // Unique identifier for this editor
    // +++
    field: "editor-1",
    // +++
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        // Required, Liveblocks extension handles its own history
        undoRedo: false,
      }),
      liveblocks,
    ],
  });

  return <EditorContent editor={editor} />;
}

function EditorTwo() {
  const liveblocks = useLiveblocksExtension({
    // Different unique identifier
    // +++
    field: "editor-2",
    // +++
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        // Required, Liveblocks extension handles its own history
        undoRedo: false,
      }),
      liveblocks,
    ],
  });

  return <EditorContent editor={editor} />;
}
```

Without the `field` option, both editors would synchronize to the same location
in the document, causing conflicts and data loss.

## Never use extensions with binary data

Never use Tiptap extensions that store binary data (such as base64-encoded
images) directly in the document. Binary data will be synchronized across all
clients and can fill up your Liveblocks room extremely quickly, leading to:

- Increased bandwidth usage
- Slower synchronization
- Higher storage costs
- Potential rate limiting

### Common pitfall: Image extension

The official Tiptap
[Image extension](https://tiptap.dev/docs/editor/extensions/nodes/image) has an
`allowBase64` option. This option is **defaulted to `false`**, and it should
**never be set to `true`**.

```tsx
// ❌ NEVER DO THIS
import Image from "@tiptap/extension-image";

const editor = useEditor({
  extensions: [
    StarterKit.configure({
      // Required, Liveblocks extension handles its own history
      undoRedo: false,
    }),
    Image.configure({
      // This will quickly fill up your room and cause problems
      // +++
      allowBase64: true,
      // +++
    }),
  ],
});
```

### Recommended approach

Instead of storing images as base64 in the document:

1. Upload images to a file storage service (e.g., AWS S3, Cloudflare R2, Vercel
   Blob)
2. Store only the URL in the document
3. Reference the URL in your image nodes

```tsx
// ✅ CORRECT: Store only URLs
import Image from "@tiptap/extension-image";

const editor = useEditor({
  extensions: [
    StarterKit.configure({
      // Required, Liveblocks extension handles its own history
      undoRedo: false,
    }),
    Image.configure({
      // The default option. Never set to `true` as it will cause issues with Liveblocks
      // +++
      allowBase64: false,
      // +++
    }),
  ],
});

// When adding an image
// +++
editor.commands.setImage({
  // URL only, no base64
  src: "https://your-storage.com/images/photo.jpg",
});
// +++
```

## Prevent users from losing unsaved changes

To prevent users from accidentally losing their work when closing the browser
tab or navigating away, enable the
[`preventUnsavedChanges`](/docs/api-reference/liveblocks-react#prevent-users-losing-unsaved-changes)
option:

```tsx
import {
  LiveblocksProvider,
  RoomProvider,
} from "@liveblocks/react/suspense";

<LiveblocksProvider
  // Warn users before they leave with unsaved changes
  // +++
  preventUnsavedChanges={true}
  // +++
  // Other options
  // ...
>
  <RoomProvider id="my-room" initialPresence={{}}>
    {/* Your components */}
  </RoomProvider>
</LiveblocksProvider>;
```

`preventUnsavedChanges` asks the browser to show its built-in `beforeunload`
confirmation when the page unloads with unsaved changes. Browsers control this
dialog and may suppress it, particularly on mobile; it warns before leaving but
cannot guarantee that changes have synchronized.
[Learn more](/docs/api-reference/liveblocks-react#prevent-users-losing-unsaved-changes).
