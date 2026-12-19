import { clerkMiddleware } from "@clerk/nextjs/server"

import {
  isInternalApiRoute,
  isPublicRoute,
  SIGN_IN_URL,
  SIGN_UP_URL,
} from "@/lib/auth-routes"

export default clerkMiddleware(
  async (auth, request) => {
    const pathname = request.nextUrl.pathname

    if (isPublicRoute(pathname) || isInternalApiRoute(pathname)) {
      return
    }

    const { isAuthenticated, redirectToSignIn } = await auth()

    if (!isAuthenticated) {
      if (request.nextUrl.pathname.startsWith("/api/")) {
        return Response.json({ error: "Unauthorized" }, { status: 401 })
      }

      return redirectToSignIn()
    }
  },
  {
    signInUrl: SIGN_IN_URL,
    signUpUrl: SIGN_UP_URL,
  }
)

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
}
