"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import type { z } from "zod"
import { runCommand } from "@/lib/commands"
import * as commands from "./commands"

export type EntryFields = { title: string; categoryId?: string | null; taskId?: string | null; note?: string | null }

export async function startTimer(input: Omit<EntryFields, "note">) {
  return runCommand(commands.startTimer, input)
}

export async function stopTimer() {
  return runCommand(commands.stopTimer, {})
}

export async function addEntry(input: z.input<typeof commands.entryInput>) {
  return runCommand(commands.addEntry, input)
}

export async function updateEntry(entryId: string, input: EntryFields & { startedAt: string | Date; endedAt: string | Date | null }) {
  return runCommand(commands.updateEntry, { ...input, id: entryId })
}

export async function deleteEntry(entryId: string) {
  return runCommand(commands.deleteEntry, { id: entryId })
}
