import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { defineCommand } from "@/lib/commands"
import { id } from "@/lib/schemas"
import { FEELING_IDS } from "@/lib/wellbeing"

const energy = z.union([z.literal(1), z.literal(2), z.literal(3)])

export const addCheckin = defineCommand({
  name: "checkins.add",
  title: "Check in",
  description: "Records how you feel right now in one word (calm, content, focused, tense, tired or low), and optionally your energy (1 low, 2 steady, 3 high).",
  feature: "checkin",
  kind: "write",
  input: z.object({ feeling: z.enum(FEELING_IDS), energy: energy.nullable().optional() }),
  run: async ({ feeling, energy: level }) => {
    const [row] = await getSql()<{ id: string }[]>`insert into checkins (feeling, energy) values (${feeling}, ${level ?? null}) returning id`
    return row.id
  },
})

export const setCheckinEnergy = defineCommand({
  name: "checkins.setEnergy",
  title: "Add energy to a check-in",
  description: "Sets the energy of a check-in you just made: 1 low, 2 steady, 3 high.",
  feature: "checkin",
  kind: "write",
  input: z.object({ id, energy }),
  run: async ({ id: checkinId, energy: level }) => {
    await getSql()`update checkins set energy = ${level} where id = ${checkinId}`
    return null
  },
})

export const CHECKIN_COMMANDS = [addCheckin, setCheckinEnergy]
