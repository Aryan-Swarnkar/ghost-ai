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

function normalizePath(path: string): string {
  if (path.length > 1 && path.endsWith("/")) {
    return path.slice(0, -1)
  }

  return path
}

export const SIGN_IN_PATH = toPathname(
  process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL,
  "/sign-in"
)

export const SIGN_UP_PATH = toPathname(
  process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL,
  "/sign-up"
)

export const EDITOR_PATH = "/editor"

const PUBLIC_ROUTES = [SIGN_IN_PATH, SIGN_UP_PATH].filter(
  (path) => path !== "/"
)

export function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )
}
