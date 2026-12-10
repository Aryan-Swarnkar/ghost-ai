import { currentUser } from "@clerk/nextjs/server"

export async function getCurrentUserEmail(): Promise<string | null> {
  const user = await currentUser()
  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses[0]?.emailAddress ??
    null

  return email ? email.trim().toLowerCase() : null
}
