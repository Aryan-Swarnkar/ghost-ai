import { Check, Ghost } from "lucide-react"
import type { ReactNode } from "react"

const FEATURES = [
  "Describe a system in plain English",
  "Refine the architecture with your team",
  "Generate a technical spec from the graph",
]

interface AuthLayoutProps {
  children: ReactNode
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-svh bg-page lg:grid-cols-2">
      <aside className="hidden flex-col justify-between border-r border-line bg-surface p-10 lg:flex xl:p-14">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg border border-line bg-elevated text-brand">
            <Ghost className="size-4" aria-hidden />
          </span>
          <span className="text-sm font-semibold tracking-tight text-copy">
            Ghost AI
          </span>
        </div>

        <div className="max-w-sm space-y-6">
          <div className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-copy xl:text-3xl">
              Design systems at the speed of thought.
            </h1>
            <p className="text-sm leading-relaxed text-copy-secondary">
              Describe your architecture in plain English. Ghost AI maps it onto
              a shared canvas, where your team can refine it and turn it into a
              technical spec.
            </p>
          </div>

          <ul className="space-y-2.5">
            {FEATURES.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2.5 text-sm text-copy-muted"
              >
                <Check
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden
                />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-copy-faint">
          Ghost AI — Real-time system design
        </p>
      </aside>

      <main className="flex min-h-svh items-center justify-center p-6 sm:p-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
