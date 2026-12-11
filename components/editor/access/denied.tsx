import Link from "next/link"
import { LockKeyhole } from "lucide-react"

export function AccessDenied() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-page px-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl border border-line bg-surface text-copy-muted">
        <LockKeyhole className="size-5" aria-hidden />
      </div>
      <h1 className="mt-5 text-lg font-semibold tracking-tight text-copy">
        Access denied
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-copy-muted">
        You don&apos;t have access to this project, or it no longer exists.
      </p>
      <Link
        href="/editor"
        className="mt-6 inline-flex h-9 items-center justify-center rounded-lg border border-line bg-surface px-3 text-sm font-medium text-copy-secondary transition-colors hover:bg-elevated hover:text-copy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        Back to projects
      </Link>
    </main>
  )
}
