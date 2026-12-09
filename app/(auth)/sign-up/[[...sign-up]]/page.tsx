import { SignUp } from "@clerk/nextjs"
import { Suspense } from "react"

import { EDITOR_PATH } from "@/lib/auth-routes"

export default function SignUpPage() {
  return (
    <Suspense>
      <SignUp
        fallbackRedirectUrl={EDITOR_PATH}
        signInFallbackRedirectUrl={EDITOR_PATH}
      />
    </Suspense>
  )
}
