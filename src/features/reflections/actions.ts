"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import { runCommand } from "@/lib/commands"
import * as commands from "./commands"

export async function closeDay(date: string, counts: { tomorrow: number; later: number; letGo: number }) {
  return runCommand(commands.closeDay, { date, ...counts })
}

export async function saveGoodThings(date: string, items: string[]) {
  return runCommand(commands.saveGoodThings, { date, items })
}

export async function saveWoop(weekStart: string, woop: { wish: string; outcome: string; obstacle: string; plan: string }) {
  return runCommand(commands.saveWoop, { weekStart, ...woop })
}

export async function keepInSweep(weekStart: string, taskId: string) {
  return runCommand(commands.keepInSweep, { weekStart, taskId })
}
