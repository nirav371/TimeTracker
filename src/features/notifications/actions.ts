"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import { runCommand } from "@/lib/commands"
import type { NotificationPrefs } from "@/lib/prefs"
import * as commands from "./commands"

export async function addDevice(device: { endpoint: string; p256dh: string; auth: string; label: string | null }) {
  return runCommand(commands.addDevice, device)
}

export async function removeDevice(endpoint: string) {
  return runCommand(commands.removeDevice, { endpoint })
}

export async function updateNotifications(prefs: NotificationPrefs) {
  return runCommand(commands.updateNotifications, prefs)
}

export async function sendTestNotification() {
  return runCommand(commands.sendTest, {})
}
