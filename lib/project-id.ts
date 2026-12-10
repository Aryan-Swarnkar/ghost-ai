import { slugify } from "@/lib/slug"

const PROJECT_ID_PATTERN = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u
const ROOM_SUFFIX_BYTES = 3

export function isProjectId(value: string): boolean {
  return PROJECT_ID_PATTERN.test(value)
}

export function createRoomSuffix(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ROOM_SUFFIX_BYTES))

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    ""
  )
}

export function buildRoomId(name: string, suffix: string): string {
  const slug = slugify(name)

  return slug.length > 0 ? `${slug}-${suffix}` : ""
}
