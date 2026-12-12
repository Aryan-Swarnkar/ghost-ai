import { clerkClient } from "@clerk/nextjs/server"

export interface ClerkUserProfile {
  name: string | null
  imageUrl: string | null
}

const CLERK_EMAIL_BATCH_SIZE = 100

export async function getClerkProfilesByEmail(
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

  try {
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
      const { data } = await client.users.getUserListWithoutCount({
        emailAddress: batch,
        limit: batch.length,
      })

      for (const user of data) {
        const profile: ClerkUserProfile = {
          name: user.fullName?.trim() || user.username?.trim() || null,
          imageUrl: user.imageUrl || null,
        }

        for (const emailAddress of user.emailAddresses) {
          profiles.set(
            emailAddress.emailAddress.trim().toLowerCase(),
            profile
          )
        }
      }
    }
  } catch (error) {
    console.error("Failed to load Clerk user profiles", error)
  }

  return profiles
}
