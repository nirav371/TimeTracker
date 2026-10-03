"use client"

import { useTransition } from "react"
import { toast } from "sonner"

type Result = { ok: true; data: unknown } | { ok: false; error: string }

/**
 * Runs server actions inside a transition and toasts failures.
 * `run` resolves to true when the action succeeded.
 */
export function useAction() {
  const [pending, startTransition] = useTransition()

  function run(action: () => Promise<Result>, success?: string): Promise<boolean> {
    return new Promise((resolve) => {
      startTransition(async () => {
        try {
          const result = await action()
          if (!result.ok) {
            toast.error(result.error)
            resolve(false)
            return
          }
          if (success) toast.success(success)
          resolve(true)
        } catch {
          toast.error("Could not reach the server.")
          resolve(false)
        }
      })
    })
  }

  return { pending, run }
}
