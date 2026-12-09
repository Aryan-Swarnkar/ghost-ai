import { clerkMiddleware } from "@clerk/nextjs/server"

import {
  isPublicRoute,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "@/lib/auth-routes"

export default clerkMiddleware(
  async (auth, request) => {
    if (isPublicRoute(request.nextUrl.pathname)) {
      return
    }

    const { isAuthenticated, redirectToSignIn } = await auth()

    if (!isAuthenticated) {
      return redirectToSignIn()
    }
  },
  {
    signInUrl: SIGN_IN_PATH,
    signUpUrl: SIGN_UP_PATH,
  }
)

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
}
