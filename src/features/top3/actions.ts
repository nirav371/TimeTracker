"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import { runCommand } from "@/lib/commands"
import * as commands from "./commands"

export async function setTop3(date: string, taskIds: string[]) {
  return runCommand(commands.setTop3, { date, taskIds })
}
