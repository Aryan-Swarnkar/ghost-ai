import { currentUser } from "@clerk/nextjs/server"

export interface CurrentUserProfile {
  email: string | null
  name: string
  avatar: string
}

export async function getCurrentUserProfile(): Promise<CurrentUserProfile> {
  const user = await currentUser()
  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses[0]?.emailAddress ??
    null
  const normalizedEmail = email ? email.trim().toLowerCase() : null
  const name =
    user?.fullName?.trim() ||
    user?.username?.trim() ||
    normalizedEmail ||
    "Anonymous"

  return {
    email: normalizedEmail,
    name,
    avatar: user?.imageUrl ?? "",
  }
}

export async function getCurrentUserEmail(): Promise<string | null> {
  const profile = await getCurrentUserProfile()

  return profile.email
}
