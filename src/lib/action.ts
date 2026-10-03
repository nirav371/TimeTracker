import "server-only"
import { revalidatePath } from "next/cache"
import { ZodError } from "zod"

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string }

/** A message thrown on purpose for the user to read. */
export class UserError extends Error {}

/**
 * Runs a mutation, refreshes every page (they all read live data) and turns
 * failures into a result the client can show instead of an error page.
 */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await fn()
    revalidatePath("/", "layout")
    return { ok: true, data }
  } catch (err) {
    if (err instanceof ZodError) return { ok: false, error: err.issues[0]?.message ?? "Invalid input." }
    if (err instanceof UserError) return { ok: false, error: err.message }
    console.error(err)
    return { ok: false, error: "Something went wrong. Please try again." }
  }
}
