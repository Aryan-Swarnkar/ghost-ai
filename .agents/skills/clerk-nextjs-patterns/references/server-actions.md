# Server Actions

Server Actions are public endpoints. Always verify auth.

## Basic Protection

```typescript
'use server'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'

export async function createPost(formData: FormData) {
  const { userId } = await auth.protect()

  const title = formData.get('title') as string
  await db.posts.create({ data: { title, authorId: userId } })
  revalidatePath('/posts')
}
```

`auth.protect()` returns the signed-in auth object. For signed-out Server Action calls, Core 3 (v7+) returns `401`, while Core 2 (v6) can return `404` for non-document requests. A `404` is not a reliable signed-out signal; the org, role, and permission examples below use `auth.protect()` for authentication and throw only for application-level authorization failures.

## Client-Managed Sign-In Recovery

If the client decides when to start sign-in and the request reaches the action, check `auth()` and return a serializable result instead of relying on the HTTP status from `auth.protect()`:

```typescript
'use server'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'

type CreatePostResult =
  | { status: 'signed-out' }
  | { status: 'forbidden' }
  | { status: 'created' }

export async function createPost(formData: FormData): Promise<CreatePostResult> {
  const { userId, has } = await auth()
  if (!userId) {
    return { status: 'signed-out' }
  }
  if (!(await has({ permission: 'org:post:create' }))) {
    return { status: 'forbidden' }
  }

  const title = formData.get('title') as string
  await db.posts.create({ data: { title, authorId: userId } })
  revalidatePath('/posts')
  return { status: 'created' }
}
```

The client starts sign-in only for `status: 'signed-out'`. `status: 'forbidden'` is an authorization failure and must not trigger sign-in. Treat a `404` as an authorization failure, not a sign-in signal: `auth.protect({ permission })` returns `404` for a signed-in user without permission, and in Core 2 (v6) a signed-out non-document request can also return `404`. The explicit result avoids that ambiguity.

On non-public routes, `clerkMiddleware` in `proxy.ts` can redirect a signed-out or expired session before the action runs, so the client receives the sign-in redirect instead of `status: 'signed-out'`. Use this pattern only where the middleware lets the request through, or change `proxy.ts` to allow Server Action requests before relying on the client recovery branch.

## Org + Role Check (B2B)

```typescript
'use server'
import { auth } from '@clerk/nextjs/server'

export async function createTeamProject(formData: FormData) {
  const { orgId, orgRole } = await auth.protect()
  if (!orgId) throw new Error('Must be in an organization')
  if (orgRole !== 'org:admin') throw new Error('Only admins can create projects')

  const name = formData.get('name') as string
  await db.projects.create({ data: { name, organizationId: orgId } })
}
```

## Permission Check (RBAC)

```typescript
'use server'
import { auth } from '@clerk/nextjs/server'

export async function deleteProject(projectId: string) {
  const { orgId, has } = await auth.protect()
  if (!orgId) throw new Error('Unauthorized')

  const canDelete = await has({ permission: 'org:project:delete' })
  if (!canDelete) throw new Error('Missing permission')

  await db.projects.delete({ where: { id: projectId, organizationId: orgId } })
}
```

> **Version note:** On `@clerk/nextjs` v5, `protect()` is synchronous: call `auth().protect()`; `isAuthenticated` is unavailable, so use `if (!userId)` for manual checks. On v6 and later, use `await auth.protect()`.

[Docs](https://clerk.com/docs/reference/nextjs/server-actions)
