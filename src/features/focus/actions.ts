"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import type { z } from "zod"
import { runCommand } from "@/lib/commands"
import * as commands from "./commands"

export async function saveFocusSession(input: z.input<typeof commands.sessionInput>) {
  return runCommand(commands.saveFocusSession, input)
}

/** How focused a session felt: 1 scattered, 2 okay, 3 deep. */
export async function rateFocusSession(sessionId: string, quality: 1 | 2 | 3) {
  return runCommand(commands.rateFocusSession, { id: sessionId, quality })
}
