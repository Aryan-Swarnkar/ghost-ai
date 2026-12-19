function toPathname(url: string | undefined, fallback: string): string {
  if (!url) return fallback

  if (url.startsWith("/")) {
    return normalizePath(url)
  }

  try {
    return normalizePath(new URL(url).pathname) || fallback
  } catch {
    return fallback
  }
}

function toUrl(url: string | undefined, fallback: string): string {
  if (!url) return fallback

  if (url.startsWith("/")) {
    return normalizePath(url)
  }

  try {
    return new URL(url).toString()
  } catch {
    return fallback
  }
}

function normalizePath(path: string): string {
  if (path.length > 1 && path.endsWith("/")) {
    return path.slice(0, -1)
  }

  return path
}

export const SIGN_IN_URL = toUrl(
  process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL,
  "/sign-in"
)

export const SIGN_UP_URL = toUrl(
  process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL,
  "/sign-up"
)

const SIGN_IN_PATH = toPathname(SIGN_IN_URL, "/sign-in")
const SIGN_UP_PATH = toPathname(SIGN_UP_URL, "/sign-up")

export const EDITOR_PATH = "/editor"

const PUBLIC_ROUTES = [SIGN_IN_PATH, SIGN_UP_PATH].filter(
  (path) => path !== "/"
)

const INTERNAL_API_ROUTES = ["/api/internal/project-cleanup"]

export function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )
}

// Internal operational routes bypass Clerk middleware and enforce their own
// shared-secret authentication in the route handler.
export function isInternalApiRoute(pathname: string): boolean {
  return INTERNAL_API_ROUTES.includes(pathname)
}
