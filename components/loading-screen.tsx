import { Loader2 } from "lucide-react"

export function LoadingScreen() {
  return (
    <div
      role="status"
      className="flex min-h-svh items-center justify-center bg-page"
    >
      <Loader2 className="size-5 animate-spin text-copy-muted" aria-hidden />
      <span className="sr-only">Loading</span>
    </div>
  )
}
