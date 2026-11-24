"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import { runCommand } from "@/lib/commands"
import type { Energy, Feeling } from "@/lib/wellbeing"
import * as commands from "./commands"

export async function addCheckin(feeling: Feeling) {
  return runCommand(commands.addCheckin, { feeling })
}

export async function setCheckinEnergy(checkinId: string, energy: Energy) {
  return runCommand(commands.setCheckinEnergy, { id: checkinId, energy })
}
