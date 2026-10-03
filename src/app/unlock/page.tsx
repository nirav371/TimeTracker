import type { Metadata } from "next"
import { Hourglass } from "lucide-react"
import { UnlockForm } from "./unlock-form"

export const metadata: Metadata = { title: "Unlock" }

export default function UnlockPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-xs space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Hourglass className="size-5" />
          </div>
          <h1 className="font-heading text-xl font-semibold">TimeTracker</h1>
          <p className="text-sm text-muted-foreground">Enter your passcode to continue.</p>
        </div>
        <UnlockForm />
      </div>
    </main>
  )
}
