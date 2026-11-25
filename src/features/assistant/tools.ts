import "server-only"
import type Anthropic from "@anthropic-ai/sdk"
import { z } from "zod"
import type { FeatureKey } from "@/content/features"
import { HIDDEN_COMMANDS, toolNameFor } from "@/lib/assistant"
import { COMMANDS } from "@/lib/command-registry"
import type { Command } from "@/lib/commands"
import { readsFor, type ReadTool } from "./reads"

// The assistant's tools: the read tools, then every command it may propose,
// in a fixed order so the cached prefix stays the same between requests.

type InputSchema = Anthropic.Beta.BetaTool.InputSchema

function schemaOf(input: z.ZodType): InputSchema {
  const json = z.toJSONSchema(input, { io: "input", unrepresentable: "any" }) as Record<string, unknown>
  delete json.$schema
  return { type: "object", ...json } as InputSchema
}

/** A command's input, plus the one line you'll see when asked to confirm it. */
function commandSchema(command: Command): InputSchema {
  const schema = schemaOf(command.input) as InputSchema & { properties?: Record<string, unknown>; required?: string[] }
  return {
    ...schema,
    properties: {
      ...(schema.properties ?? {}),
      summary: {
        type: "string",
        maxLength: 160,
        description: "One short line in plain words saying exactly what this will do, using names not ids, shown to the user to confirm. E.g. “Add the task ‘Call the bank’, due tomorrow”.",
      },
    },
    required: [...(schema.required ?? []), "summary"],
  }
}

/** Commands on offer with these features switched on. */
export function commandsFor(enabled: FeatureKey[]): Command[] {
  return COMMANDS.filter((c) => !HIDDEN_COMMANDS.has(c.name) && (!c.feature || enabled.includes(c.feature)))
}

export function toolsFor(enabled: FeatureKey[]): { tools: Anthropic.Beta.BetaTool[]; reads: Map<string, ReadTool>; commands: Map<string, Command> } {
  const reads = readsFor(enabled)
  const commands = commandsFor(enabled)
  const tools: Anthropic.Beta.BetaTool[] = [
    ...reads.map((r) => ({ name: r.name, description: r.description, input_schema: schemaOf(r.input) })),
    ...commands.map((c) => ({
      name: toolNameFor(c.name),
      description: `${c.title}. ${c.description}${c.kind === "destructive" ? " This deletes or removes something." : ""}`,
      input_schema: commandSchema(c),
    })),
  ]
  return { tools, reads: new Map(reads.map((r) => [r.name, r])), commands: new Map(commands.map((c) => [toolNameFor(c.name), c])) }
}
