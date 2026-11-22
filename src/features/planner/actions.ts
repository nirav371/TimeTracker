"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import type { z } from "zod"
import { runCommand } from "@/lib/commands"
import * as commands from "./commands"
import type { BlockInput, blockStatus } from "./commands"

export async function createBlock(input: BlockInput) {
  return runCommand(commands.createBlock, input)
}

export async function updateBlock(blockId: string, input: BlockInput) {
  return runCommand(commands.updateBlock, { ...input, id: blockId })
}

export async function moveBlock(blockId: string, startsAt: string, endsAt: string) {
  return runCommand(commands.moveBlock, { id: blockId, startsAt, endsAt })
}

export async function setBlockStatus(blockId: string, status: z.input<typeof blockStatus>, actualMinutes?: number | null) {
  return runCommand(commands.setBlockStatus, { id: blockId, status, actualMinutes })
}

export async function scheduleTask(taskId: string, startsAt: string) {
  return runCommand(commands.scheduleTask, { taskId, startsAt })
}

export async function deleteBlock(blockId: string) {
  return runCommand(commands.deleteBlock, { id: blockId })
}
