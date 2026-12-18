import { slugify } from "@/lib/slug"

const PROJECT_ID_PATTERN = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u
const ROOM_SUFFIX_BYTES = 3

export const MAX_PROJECT_ID_LENGTH = 128

export function isNewProjectId(value: string): boolean {
  return (
    value.length <= MAX_PROJECT_ID_LENGTH &&
    PROJECT_ID_PATTERN.test(value)
  )
}

// Legacy project IDs were not length-bounded. Existing IDs must remain usable
// even though new room IDs are capped at Liveblocks' 128-character limit.
export function isProjectLookupId(value: string): boolean {
  return value.length > 0 && PROJECT_ID_PATTERN.test(value)
}

export function createProjectIdSuffix(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ROOM_SUFFIX_BYTES))

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    ""
  )
}

export function buildProjectId(name: string, suffix: string): string {
  const slug = slugify(name)
  const maxSlugLength = MAX_PROJECT_ID_LENGTH - suffix.length - 1
  const truncatedSlug =
    maxSlugLength > 0 ? slug.slice(0, maxSlugLength) : ""
  // Do not leave a lone high surrogate when the cut splits a surrogate pair.
  const completeSlug = /[\uD800-\uDBFF]$/.test(truncatedSlug)
    ? truncatedSlug.slice(0, -1)
    : truncatedSlug
  const boundedSlug = completeSlug.replace(/-+$/g, "")
  const projectId = boundedSlug.length > 0 ? `${boundedSlug}-${suffix}` : ""

  return isNewProjectId(projectId) ? projectId : ""
}
