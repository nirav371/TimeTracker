"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import { runCommand } from "@/lib/commands"
import * as commands from "./commands"

export async function startPath(pathId: string) {
  return runCommand(commands.startPath, { pathId })
}

export async function nextStep(pathId: string, skip = false) {
  return runCommand(commands.nextStep, { pathId, skip })
}

export async function pausePath(pathId: string, paused: boolean) {
  return runCommand(commands.pausePath, { pathId, paused })
}

export async function leavePath(pathId: string) {
  return runCommand(commands.leavePath, { pathId })
}
