import "server-only"
import { z } from "zod"
import { getSql } from "@/lib/db"
import { UserError } from "@/lib/action"
import { defineCommand } from "@/lib/commands"
import { hexColor, id, orderedIds, title } from "@/lib/schemas"
import { isValidTimeZone } from "@/lib/time"
import { appearanceInput, dashboardInput, moneyInput } from "@/lib/prefs"
import { getSettingsForAction } from "./queries"
import { isAvailable, isLocked, presetOverrides } from "@/lib/features"
import { WIDGET_IDS } from "@/lib/widgets"
import { FEATURE_PRESETS, FEATURES, type FeaturePreset } from "@/content/features"

export const settingsInput = z
  .object({
    timezone: z.string().refine(isValidTimeZone, { message: "Unknown timezone." }),
    weekStart: z.number().int().min(0).max(6),
    dayStartHour: z.number().int().min(0).max(23),
    dayEndHour: z.number().int().min(1).max(24),
    focusMinutes: z.number().int().min(1).max(180),
    shortBreak: z.number().int().min(1).max(60),
    longBreak: z.number().int().min(1).max(120),
  })
  .refine((s) => s.dayEndHour > s.dayStartHour, { message: "Day must end after it starts." })

export const updateSettings = defineCommand({
  name: "settings.update",
  title: "Change general preferences",
  description: "Sets the timezone (IANA name), week start (0 = Sunday), planner day hours and focus/break lengths in minutes.",
  kind: "write",
  input: settingsInput,
  run: async (s) => {
    await getSql()`
      update settings set
        timezone = ${s.timezone}, week_start = ${s.weekStart},
        day_start_hour = ${s.dayStartHour}, day_end_hour = ${s.dayEndHour},
        focus_minutes = ${s.focusMinutes}, short_break = ${s.shortBreak}, long_break = ${s.longBreak},
        updated_at = now()
      where id = 1`
    return null
  },
})

export const setFeature = defineCommand({
  name: "settings.setFeature",
  title: "Switch a feature on or off",
  description: "Turns one feature on or off by its key. Its data is never deleted.",
  kind: "write",
  input: z.object({ key: z.string(), on: z.boolean() }),
  run: async ({ key, on }) => {
    const feature = FEATURES.find((f) => f.key === key)
    if (!feature) throw new UserError("Unknown feature.")
    if (isLocked(feature)) throw new UserError(`${feature.label} is always on.`)
    if (!isAvailable(feature)) throw new UserError(`${feature.label} isn't built yet.`)
    await getSql()`
      update settings set features = features || jsonb_build_object(${key}::text, ${on}::boolean), updated_at = now()
      where id = 1`
    return null
  },
})

export const applyFeaturePreset = defineCommand({
  name: "settings.applyPreset",
  title: "Apply a feature preset",
  description: "Switches features to a preset: minimal, balanced (shown as Recommended; the default) or everything.",
  kind: "write",
  input: z.object({ preset: z.enum(Object.keys(FEATURE_PRESETS) as [FeaturePreset, ...FeaturePreset[]]) }),
  run: async ({ preset }) => {
    await getSql()`update settings set features = ${getSql().json(presetOverrides(preset))}, updated_at = now() where id = 1`
    return null
  },
})

export const updateAppearance = defineCommand({
  name: "settings.updateAppearance",
  title: "Change the appearance",
  description: "Changes the theme, accent colour, corners, text size, reduce motion or reduce transparency. Only the fields given change.",
  kind: "write",
  input: appearanceInput,
  run: async (changes) => {
    const sql = getSql()
    await sql`
      update settings
      set prefs = jsonb_set(prefs, '{appearance}', coalesce(prefs->'appearance', '{}'::jsonb) || ${sql.json(changes)}),
          updated_at = now()
      where id = 1`
    return null
  },
})

export const updateDashboard = defineCommand({
  name: "settings.updateDashboard",
  title: "Arrange the dashboard",
  description: "Sets, for the phone or the desktop design, the order of Today's widgets, which are hidden, and which are half or full width (desktop), by widget id.",
  kind: "write",
  input: dashboardInput(WIDGET_IDS as unknown as [string, ...string[]]),
  run: async ({ device, ...layout }) => {
    // Rewrite both devices so an old single layout is never half-migrated.
    const { prefs } = await getSettingsForAction()
    const dashboards = { ...prefs.dashboard, [device]: layout }
    const sql = getSql()
    await sql`
      update settings set prefs = jsonb_set(prefs, '{dashboard}', ${sql.json(dashboards)}), updated_at = now()
      where id = 1`
    return null
  },
})

export const updateMoney = defineCommand({
  name: "settings.updateMoney",
  title: "Set your hourly rate",
  description: "Sets the hourly rate (or null for none) and its currency, used to show what your work time is worth. Work categories only.",
  feature: "hourly-rate",
  kind: "write",
  input: moneyInput,
  run: async (money) => {
    const sql = getSql()
    await sql`update settings set prefs = jsonb_set(prefs, '{money}', ${sql.json(money)}), updated_at = now() where id = 1`
    return null
  },
})

export const completeWelcome = defineCommand({
  name: "settings.completeWelcome",
  title: "Finish the welcome",
  description: "Marks the first-visit welcome as done, so it no longer opens on Today. The welcome page stays reachable.",
  kind: "write",
  input: z.object({}),
  run: async () => {
    const sql = getSql()
    await sql`update settings set prefs = jsonb_set(prefs, '{welcome}', ${sql.json({ done: true })}), updated_at = now() where id = 1`
    return null
  },
})

// ── Categories ──────────────────────────────────────────────────────────────

export const categoryFields = z.object({
  name: title("Name"),
  color: hexColor,
  goalMinutesPerWeek: z.number().int().positive().max(7 * 24 * 60).nullable(),
  goalType: z.enum(["at_least", "at_most"]),
  /** Work counts toward the value of time; life never does. Left out, it stays as it is (new: life). */
  kind: z.enum(["work", "life"]).optional(),
})

export type CategoryInput = z.input<typeof categoryFields>

export const createCategory = defineCommand({
  name: "categories.create",
  title: "Create a category",
  description: "Adds a category with a colour (#rrggbb), an optional weekly goal in minutes (at least or at most), and whether it is work or life.",
  kind: "write",
  input: categoryFields,
  run: async (c) => {
    const [row] = await getSql()<{ id: string }[]>`
      insert into categories (name, color, goal_minutes_per_week, goal_type, kind, sort_order)
      values (${c.name}, ${c.color}, ${c.goalMinutesPerWeek}, ${c.goalType}, ${c.kind ?? "life"},
              (select coalesce(max(sort_order), 0) + 1 from categories))
      returning id`
    return row.id
  },
})

export const updateCategory = defineCommand({
  name: "categories.update",
  title: "Edit a category",
  description: "Replaces a category's name, colour and weekly goal, and optionally whether it is work or life.",
  kind: "write",
  input: categoryFields.extend({ id }),
  run: async (c) => {
    await getSql()`
      update categories set name = ${c.name}, color = ${c.color},
        goal_minutes_per_week = ${c.goalMinutesPerWeek}, goal_type = ${c.goalType},
        kind = coalesce(${c.kind ?? null}, kind)
      where id = ${c.id}`
    return null
  },
})

export const setCategoryArchived = defineCommand({
  name: "categories.setArchived",
  title: "Archive or restore a category",
  description: "Archived categories are hidden from pickers but keep their history.",
  kind: "write",
  input: z.object({ id, archived: z.boolean() }),
  run: async ({ id: categoryId, archived }) => {
    await getSql()`update categories set archived = ${archived} where id = ${categoryId}`
    return null
  },
})

export const moveCategory = defineCommand({
  name: "categories.move",
  title: "Reorder a category",
  description: "Moves a category one place up (-1) or down (1).",
  kind: "write",
  input: z.object({ id, direction: z.union([z.literal(-1), z.literal(1)]) }),
  run: async ({ id: categoryId, direction }) => {
    await getSql().begin(async (tx) => {
      const rows = await tx<{ id: string }[]>`select id from categories where not archived order by sort_order, name`
      const i = rows.findIndex((r) => r.id === categoryId)
      const j = i + direction
      if (i < 0 || j < 0 || j >= rows.length) return
      // Renumber everything so equal sort orders cannot make the swap a no-op.
      const order = rows.map((r) => r.id)
      ;[order[i], order[j]] = [order[j], order[i]]
      for (const [n, rowId] of order.entries()) await tx`update categories set sort_order = ${n + 1} where id = ${rowId}`
    })
    return null
  },
})

export const reorderCategories = defineCommand({
  name: "categories.reorder",
  title: "Reorder categories",
  description: "Puts categories in the given order (category ids, first to last). This order is used in pickers and Insights.",
  kind: "write",
  input: z.object({ ids: orderedIds }),
  run: async ({ ids }) => {
    await getSql()`
      update categories c set sort_order = o.pos
      from unnest(${ids}::uuid[]) with ordinality as o(id, pos)
      where c.id = o.id`
    return null
  },
})

export const deleteCategory = defineCommand({
  name: "categories.delete",
  title: "Delete a category",
  description: "Deletes a category. Its tasks, blocks and habits are kept and become uncategorised.",
  kind: "destructive",
  input: z.object({ id }),
  run: async ({ id: categoryId }) => {
    await getSql()`delete from categories where id = ${categoryId}`
    return null
  },
})

export const SETTINGS_COMMANDS = [
  updateSettings,
  setFeature,
  applyFeaturePreset,
  updateAppearance,
  updateDashboard,
  updateMoney,
  completeWelcome,
  createCategory,
  updateCategory,
  setCategoryArchived,
  moveCategory,
  reorderCategories,
  deleteCategory,
]
