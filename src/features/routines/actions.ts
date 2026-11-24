"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import { runCommand } from "@/lib/commands"
import * as commands from "./commands"
import type { RoutineInput, RoutineItemInput } from "./commands"

export async function createRoutine(input: RoutineInput) {
  return runCommand(commands.createRoutine, input)
}

export async function updateRoutine(routineId: string, input: RoutineInput) {
  return runCommand(commands.updateRoutine, { ...input, id: routineId })
}

export async function deleteRoutine(routineId: string) {
  return runCommand(commands.deleteRoutine, { id: routineId })
}

export async function addRoutineItem(routineId: string, input: RoutineItemInput) {
  return runCommand(commands.addRoutineStep, { ...input, routineId })
}

export async function updateRoutineItem(itemId: string, input: RoutineItemInput) {
  return runCommand(commands.updateRoutineStep, { ...input, id: itemId })
}

export async function deleteRoutineItem(itemId: string) {
  return runCommand(commands.deleteRoutineStep, { id: itemId })
}

export async function moveRoutineItem(itemId: string, direction: -1 | 1) {
  return runCommand(commands.moveRoutineStep, { id: itemId, direction })
}

/** Turns a routine into time blocks on `date`, back to back from `start`. Returns how many were created. */
export async function applyRoutine(routineId: string, date: string, start: string) {
  return runCommand(commands.applyRoutine, { routineId, date, start })
}

export async function reorderRoutineItems(routineId: string, ids: string[]) {
  return runCommand(commands.reorderRoutineSteps, { routineId, ids })
}

/** Records a played routine (and, with the time log on, its time). */
export async function logRoutineRun(input: { routineId: string; startedAt: string; endedAt: string; stepsDone: number; stepsSkipped: number; completed: boolean }) {
  return runCommand(commands.logRoutineRun, input)
}
