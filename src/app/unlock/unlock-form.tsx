"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { unlock, type UnlockState } from "./actions"

const initial: UnlockState = { error: null }

export function UnlockForm() {
  const [state, action, pending] = useActionState(unlock, initial)
  return (
    <form action={action} className="space-y-3">
      <Input
        name="passcode"
        type="password"
        autoComplete="current-password"
        placeholder="Passcode"
        aria-label="Passcode"
        aria-invalid={state.error ? true : undefined}
        autoFocus
        required
        className="h-10"
      />
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="h-10 w-full" disabled={pending}>
        {pending ? "Checking…" : "Unlock"}
      </Button>
    </form>
  )
}
