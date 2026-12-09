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

`auth.protect()` returns the signed-in auth object and rejects signed-out calls with the documented `401` response from a Server Action. The examples below use it for authentication; their `throw` statements cover application-level authorization failures only.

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

> **Core 2 ONLY (skip if current SDK):** `isAuthenticated` is not available, and `protect()` is synchronous: call `auth().protect()`. For manual checks, use `if (!userId)` instead.

[Docs](https://clerk.com/docs/reference/nextjs/server-actions)
