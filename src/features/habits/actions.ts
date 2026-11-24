"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import { runCommand } from "@/lib/commands"
import * as commands from "./commands"
import type { HabitInput } from "./commands"

export async function createHabit(input: HabitInput) {
  return runCommand(commands.createHabit, input)
}

export async function updateHabit(habitId: string, input: HabitInput) {
  return runCommand(commands.updateHabit, { ...input, id: habitId })
}

export async function setHabitArchived(habitId: string, archived: boolean) {
  return runCommand(commands.setHabitArchived, { id: habitId, archived })
}

export async function deleteHabit(habitId: string) {
  return runCommand(commands.deleteHabit, { id: habitId })
}

/** Sets the count logged for a day. Zero removes the log. Future days are refused. */
export async function setHabitCount(habitId: string, date: string, count: number) {
  return runCommand(commands.logHabit, { habitId, date, count })
}

/** Marks a scheduled day as a rest day (or clears it). Rest days never count against a habit. */
export async function setRestDay(habitId: string, date: string, rest: boolean) {
  return runCommand(commands.setRestDay, { habitId, date, rest })
}

export async function reorderHabits(ids: string[]) {
  return runCommand(commands.reorderHabits, { ids })
}
