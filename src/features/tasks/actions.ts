"use server"

// Server actions for the UI. Each is a thin wrapper over a command
// (./commands.ts), which owns validation and logic.

import { runCommand } from "@/lib/commands"
import * as commands from "./commands"
import type { TaskInput } from "./commands"

export async function createTask(input: TaskInput) {
  return runCommand(commands.createTask, input)
}

export async function updateTask(taskId: string, input: TaskInput) {
  return runCommand(commands.updateTask, { ...input, id: taskId })
}

export async function setTaskStatus(taskId: string, status: "todo" | "doing" | "done") {
  return runCommand(commands.setTaskStatus, { id: taskId, status })
}

export async function deleteTask(taskId: string) {
  return runCommand(commands.deleteTask, { id: taskId })
}

/** Lets a task go on purpose, or brings it back. */
export async function letGoTask(taskId: string, letGo: boolean) {
  return runCommand(commands.letGoTask, { id: taskId, letGo })
}
