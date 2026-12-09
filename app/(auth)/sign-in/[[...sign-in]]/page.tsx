import { SignIn } from "@clerk/nextjs"
import { Suspense } from "react"

import { EDITOR_PATH } from "@/lib/auth-routes"

export default function SignInPage() {
  return (
    <Suspense>
      <SignIn fallbackRedirectUrl={EDITOR_PATH} />
    </Suspense>
  )
}
