"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import type { z } from "zod"
import { runCommand } from "@/lib/commands"
import * as commands from "./commands"

export async function saveFocusSession(input: z.input<typeof commands.sessionInput>) {
  return runCommand(commands.saveFocusSession, input)
}
