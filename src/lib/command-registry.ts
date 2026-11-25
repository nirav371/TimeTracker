import "server-only"
import { z } from "zod"
import { FOCUS_COMMANDS } from "@/features/focus/commands"
import { QUOTE_COMMANDS } from "@/features/quotes/commands"
import { CAPTURE_COMMANDS } from "@/features/captures/commands"
import { TOP3_COMMANDS } from "@/features/top3/commands"
import { TIMELOG_COMMANDS } from "@/features/timelog/commands"
import { REFLECTION_COMMANDS } from "@/features/reflections/commands"
import { CHECKIN_COMMANDS } from "@/features/checkins/commands"
import { NOTIFICATION_COMMANDS } from "@/features/notifications/commands"
import { PATH_COMMANDS } from "@/features/paths/commands"
import { HABIT_COMMANDS } from "@/features/habits/commands"
import { PLANNER_COMMANDS } from "@/features/planner/commands"
import { REVIEW_COMMANDS } from "@/features/review/commands"
import { ROUTINE_COMMANDS } from "@/features/routines/commands"
import { SETTINGS_COMMANDS } from "@/features/settings/commands"
import { TASK_COMMANDS } from "@/features/tasks/commands"
import type { Command } from "./commands"

// Every command in the app, in one list. A new feature's commands are added
// here once; the assistant (Subplan 11) will expose exactly this list.

export const COMMANDS: readonly Command[] = [
  ...TASK_COMMANDS,
  ...PLANNER_COMMANDS,
  ...HABIT_COMMANDS,
  ...ROUTINE_COMMANDS,
  ...FOCUS_COMMANDS,
  ...REVIEW_COMMANDS,
  ...SETTINGS_COMMANDS,
  ...QUOTE_COMMANDS,
  ...CAPTURE_COMMANDS,
  ...TOP3_COMMANDS,
  ...TIMELOG_COMMANDS,
  ...REFLECTION_COMMANDS,
  ...CHECKIN_COMMANDS,
  ...NOTIFICATION_COMMANDS,
  ...PATH_COMMANDS,
] as readonly Command[]

export function getCommand(name: string): Command | undefined {
  return COMMANDS.find((c) => c.name === name)
}

/** Commands as tool definitions: name, description and a JSON Schema of the input. */
export function describeCommands() {
  return COMMANDS.map((c) => ({
    name: c.name,
    title: c.title,
    description: c.description,
    kind: c.kind,
    feature: c.feature ?? null,
    inputSchema: z.toJSONSchema(c.input, { io: "input", unrepresentable: "any" }),
  }))
}
