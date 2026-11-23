"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import { runCommand } from "@/lib/commands"
import type { CaptureKind } from "@/lib/captures"
import * as commands from "./commands"

export async function createCapture(text: string, kind: CaptureKind = "inbox", remindAt: string | null = null) {
  return runCommand(commands.createCapture, { text, kind, remindAt })
}

export async function updateCapture(captureId: string, text: string) {
  return runCommand(commands.updateCapture, { id: captureId, text })
}

export async function keepAsNote(captureId: string, toInbox = false) {
  return runCommand(commands.keepAsNote, { id: captureId, toInbox })
}

export async function captureToTask(captureId: string, dueDate: string | null = null) {
  return runCommand(commands.captureToTask, { id: captureId, dueDate })
}

export async function setCapturePinned(captureId: string, pinned: boolean) {
  return runCommand(commands.setCapturePinned, { id: captureId, pinned })
}

export async function deleteCapture(captureId: string) {
  return runCommand(commands.deleteCapture, { id: captureId })
}

export async function setReminder(captureId: string, remindAt: string | null) {
  return runCommand(commands.setReminder, { id: captureId, remindAt })
}

export async function remindAboutTask(taskId: string, remindAt: string) {
  return runCommand(commands.remindAboutTask, { taskId, remindAt })
}

export async function completeReminder(captureId: string) {
  return runCommand(commands.completeReminder, { id: captureId })
}

export async function snoozeReminder(captureId: string, minutes: number) {
  return runCommand(commands.snoozeReminder, { id: captureId, minutes })
}

export async function markReminderShown(captureId: string) {
  return runCommand(commands.markReminderShown, { id: captureId })
}
