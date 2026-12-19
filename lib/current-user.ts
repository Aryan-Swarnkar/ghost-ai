import { currentUser } from "@clerk/nextjs/server"

export interface CurrentUserProfile {
  email: string | null
  name: string
  avatar: string
}

export async function getCurrentUserProfile(): Promise<CurrentUserProfile> {
  const user = await currentUser()
  const primaryEmail = user?.primaryEmailAddress

  // Project sharing is keyed by email, so only verified addresses may identify
  // the user. Prefer the primary address, otherwise use any verified address.
  const email =
    primaryEmail?.verification?.status === "verified"
      ? primaryEmail.emailAddress
      : (user?.emailAddresses.find(
          (address) => address.verification?.status === "verified"
        )?.emailAddress ?? null)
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
