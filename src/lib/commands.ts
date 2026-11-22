import "server-only"
import type { z } from "zod"
import type { FeatureKey } from "@/content/features"
import { featureLabel, resolveFeatures } from "./features"
import { runAction, UserError, type ActionResult } from "./action"

// The command registry. Every change to your data is a command: declared
// once with a name, a plain description, the feature it belongs to and a
// zod input schema. Server actions call commands today; the AI assistant
// (Subplan 11) will call the very same commands as tools, so anything the
// app can do, the assistant can do, with the same validation.

export type CommandKind = "write" | "destructive"

export type Command<S extends z.ZodType = z.ZodType, R = unknown> = {
  /** Dotted, stable id, e.g. "tasks.create". */
  name: string
  title: string
  /** What it does, written for a person (and for the assistant later). */
  description: string
  /** Rejected while this feature is switched off. Omit for core commands. */
  feature?: FeatureKey
  /** Destructive commands will ask for confirmation when the assistant runs them. */
  kind: CommandKind
  input: S
  run: (input: z.output<S>) => Promise<R>
}

export function defineCommand<S extends z.ZodType, R>(command: Command<S, R>): Command<S, R> {
  return command
}

async function assertFeatureEnabled(feature: FeatureKey) {
  // Imported lazily so this module stays importable in unit tests without a database.
  const { getSettingsForAction } = await import("@/features/settings/queries")
  const settings = await getSettingsForAction()
  if (!resolveFeatures(settings.features).includes(feature)) {
    throw new UserError(`${featureLabel(feature)} is switched off in Settings › Features.`)
  }
}

/** Validates the input, checks the feature is on, runs the command and refreshes the pages. */
export function runCommand<S extends z.ZodType, R>(command: Command<S, R>, input: z.input<S>): Promise<ActionResult<R>> {
  return runAction(async () => {
    if (command.feature) await assertFeatureEnabled(command.feature)
    return command.run(command.input.parse(input) as z.output<S>)
  })
}
