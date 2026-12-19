import { clerkClient } from "@clerk/nextjs/server"

export interface ClerkUserProfile {
  userId: string
  name: string | null
  imageUrl: string | null
}

const CLERK_EMAIL_BATCH_SIZE = 100

export async function getClerkProfilesByEmail(
  emails: string[]
): Promise<Map<string, ClerkUserProfile>> {
  try {
    return await fetchClerkProfilesByEmail(emails)
  } catch (error) {
    console.error("Failed to load Clerk user profiles", error)
    return new Map()
  }
}

export async function findClerkUserIdByEmail(
  email: string
): Promise<string | null> {
  const normalizedEmail = email.trim().toLowerCase()

  if (normalizedEmail.length === 0) {
    return null
  }

  const profiles = await fetchClerkProfilesByEmail([normalizedEmail])

  return profiles.get(normalizedEmail)?.userId ?? null
}

async function fetchClerkProfilesByEmail(
  emails: string[]
): Promise<Map<string, ClerkUserProfile>> {
  const normalizedEmails = Array.from(
    new Set(
      emails
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0)
    )
  )
  const profiles = new Map<string, ClerkUserProfile>()

  if (normalizedEmails.length === 0) {
    return profiles
  }

  const client = await clerkClient()

  for (
    let index = 0;
    index < normalizedEmails.length;
    index += CLERK_EMAIL_BATCH_SIZE
  ) {
    const batch = normalizedEmails.slice(
      index,
      index + CLERK_EMAIL_BATCH_SIZE
    )
    const requestedEmails = new Set(batch)
    const { data } = await client.users.getUserListWithoutCount({
      emailAddress: batch,
      limit: batch.length,
    })

    for (const user of data) {
      const profile: ClerkUserProfile = {
        userId: user.id,
        name: user.fullName?.trim() || user.username?.trim() || null,
        imageUrl: user.imageUrl || null,
      }

      for (const emailAddress of user.emailAddresses) {
        const normalizedEmail = emailAddress.emailAddress.trim().toLowerCase()

        if (requestedEmails.has(normalizedEmail)) {
          profiles.set(normalizedEmail, profile)
        }
      }
    }
  }

  return profiles
}
