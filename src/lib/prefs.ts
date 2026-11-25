import { z } from "zod"
import { ACCENT_IDS, THEME_CHOICES } from "./themes"
import { QUOTE_SOURCES, type QuoteSource } from "./quotes"
import { LAYOUT_CHOICES, type Layout, type LayoutChoice } from "./layout"
import { CURRENCIES, type Currency } from "./money"
import { DEFAULT_NUDGE_PREFS, MAX_DIGESTS, type NudgePrefs } from "./nudges"

// Preferences live in settings.prefs (jsonb). Reading is forgiving: anything
// missing, unknown or invalid falls back to its default, so old data and new
// preferences never break each other. Writing is strict (appearanceInput).
// Add a new preference group by adding a key to `prefsSchema` with a .catch().

export const RADII = ["sharp", "default", "round"] as const
export const TEXT_SIZES = ["small", "default", "large"] as const

export const DEFAULT_APPEARANCE = {
  // Black glass is the house look; every other theme is one click away.
  theme: "midnight" as (typeof THEME_CHOICES)[number],
  accent: "indigo" as (typeof ACCENT_IDS)[number],
  radius: "default" as (typeof RADII)[number],
  textSize: "default" as (typeof TEXT_SIZES)[number],
  reduceMotion: false,
  reduceTransparency: false,
  /** Phone or desktop design; "auto" follows the device. */
  layout: "auto" as LayoutChoice,
  /** Single-key shortcuts like "c" for capture (desktop). Off for people who need it (WCAG 2.1.4). */
  shortcuts: true,
  /** Light vibrations on check-offs and swipes (phone). */
  haptics: true,
}

const choice = <T extends readonly [string, ...string[]]>(values: T, fallback: T[number]) => z.enum(values).catch(fallback)

const appearanceSchema = z
  .object({
    theme: choice(THEME_CHOICES, DEFAULT_APPEARANCE.theme),
    accent: choice(ACCENT_IDS as unknown as [string, ...string[]], DEFAULT_APPEARANCE.accent),
    radius: choice(RADII, DEFAULT_APPEARANCE.radius),
    textSize: choice(TEXT_SIZES, DEFAULT_APPEARANCE.textSize),
    reduceMotion: z.boolean().catch(DEFAULT_APPEARANCE.reduceMotion),
    reduceTransparency: z.boolean().catch(DEFAULT_APPEARANCE.reduceTransparency),
    layout: choice(LAYOUT_CHOICES, DEFAULT_APPEARANCE.layout),
    shortcuts: z.boolean().catch(DEFAULT_APPEARANCE.shortcuts),
    haptics: z.boolean().catch(DEFAULT_APPEARANCE.haptics),
  })
  .catch(DEFAULT_APPEARANCE)

export const WIDGET_SIZES = ["half", "full"] as const
export type WidgetSize = (typeof WIDGET_SIZES)[number]

/** One device's dashboard: widget order, hidden widgets and (desktop) widths. New widgets appear automatically. */
export type DashboardLayout = { order: string[]; hidden: string[]; sizes: Record<string, WidgetSize> }
/** Phone and desktop arrange Today separately. */
export type Dashboards = Record<Layout, DashboardLayout>
export const DEFAULT_DASHBOARD: DashboardLayout = { order: [], hidden: [], sizes: {} }
export const DEFAULT_DASHBOARDS: Dashboards = { desktop: DEFAULT_DASHBOARD, phone: DEFAULT_DASHBOARD }

const idList = z.array(z.string().max(40)).max(50).catch([])
const layoutSchema = z
  .object({
    order: idList,
    hidden: idList,
    sizes: z
      .record(z.string().max(40), z.unknown())
      .transform((all) => Object.fromEntries(Object.entries(all).filter(([, v]) => WIDGET_SIZES.includes(v as WidgetSize))) as Record<string, WidgetSize>)
      .catch({}),
  })
  .catch(DEFAULT_DASHBOARD)

// Before Subplan 3.5 one { order, hidden } served every device; it becomes both.
const dashboardSchema = z
  .object({ desktop: z.unknown(), phone: z.unknown(), order: z.unknown(), hidden: z.unknown() })
  .partial()
  .transform((v): Dashboards => {
    if (v.desktop !== undefined || v.phone !== undefined) {
      return { desktop: layoutSchema.parse(v.desktop ?? {}), phone: layoutSchema.parse(v.phone ?? {}) }
    }
    const legacy = layoutSchema.parse({ order: v.order, hidden: v.hidden })
    return { desktop: legacy, phone: legacy }
  })
  .catch(DEFAULT_DASHBOARDS)

/** Which quote collections rotate. "mine" is your own quotes. */
export type QuotePrefs = { collections: QuoteSource[] }
export const DEFAULT_QUOTES: QuotePrefs = { collections: [...QUOTE_SOURCES] }

const quotesSchema = z
  .object({
    collections: z
      .array(z.string())
      .transform((list) => QUOTE_SOURCES.filter((s) => list.includes(s)))
      .catch(DEFAULT_QUOTES.collections),
  })
  .catch(DEFAULT_QUOTES)

/** Strict input for saving which collections rotate. */
export const quotePrefsInput = z.object({
  collections: z
    .array(z.enum(QUOTE_SOURCES))
    .min(1, { message: "Keep at least one collection, or switch Quotes off in Settings › Features." })
    .transform((list) => QUOTE_SOURCES.filter((s) => list.includes(s))),
})

/** Your hourly rate, for the value of work time. Null until you set one. */
export type MoneyPrefs = { hourlyRate: number | null; currency: Currency }
export const DEFAULT_MONEY: MoneyPrefs = { hourlyRate: null, currency: "INR" }

const moneySchema = z
  .object({
    hourlyRate: z.number().positive().max(1_000_000).nullable().catch(null),
    currency: z.enum(CURRENCIES).catch(DEFAULT_MONEY.currency),
  })
  .catch(DEFAULT_MONEY)

/** Strict input for saving the hourly rate. */
export const moneyInput = z.object({
  hourlyRate: z.number({ message: "Enter a number." }).positive({ message: "Enter a rate above zero, or leave it empty." }).max(1_000_000).nullable(),
  currency: z.enum(CURRENCIES),
})

/** Notifications: how many nudges a day at most, and when the digests come. */
export type NotificationPrefs = NudgePrefs
export const DEFAULT_NOTIFICATIONS: NotificationPrefs = DEFAULT_NUDGE_PREFS
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/

const notificationsSchema = z
  .object({
    budget: z.number().int().min(1).max(10).catch(DEFAULT_NOTIFICATIONS.budget),
    digests: z.array(z.string().regex(HH_MM)).max(MAX_DIGESTS).catch(DEFAULT_NOTIFICATIONS.digests),
  })
  .catch(DEFAULT_NOTIFICATIONS)

/** Strict input for saving notification settings. */
export const notificationsInput = z.object({
  budget: z.number().int().min(1, { message: "Allow at least one a day." }).max(10),
  digests: z
    .array(z.string().regex(HH_MM, { message: "Use a time like 18:00." }))
    .max(MAX_DIGESTS, { message: `Up to ${MAX_DIGESTS} digests a day.` })
    .transform((list) => [...new Set(list)].sort()),
})

/** The first-visit welcome: once done it stops opening on Today (the page stays reachable). */
export type WelcomePrefs = { done: boolean }
export const DEFAULT_WELCOME: WelcomePrefs = { done: false }

const welcomeSchema = z.object({ done: z.boolean().catch(false) }).catch(DEFAULT_WELCOME)

// Each group carries its own .catch(), so a missing or broken group falls back
// on its own and never resets the others.
const prefsSchema = z
  .object({
    appearance: appearanceSchema,
    dashboard: dashboardSchema,
    quotes: quotesSchema,
    money: moneySchema,
    notifications: notificationsSchema,
    welcome: welcomeSchema,
  })
  .catch({
    appearance: DEFAULT_APPEARANCE,
    dashboard: DEFAULT_DASHBOARDS,
    quotes: DEFAULT_QUOTES,
    money: DEFAULT_MONEY,
    notifications: DEFAULT_NOTIFICATIONS,
    welcome: DEFAULT_WELCOME,
  })

export type Appearance = typeof DEFAULT_APPEARANCE
export type Prefs = {
  appearance: Appearance
  dashboard: Dashboards
  quotes: QuotePrefs
  money: MoneyPrefs
  notifications: NotificationPrefs
  welcome: WelcomePrefs
}

export function parsePrefs(raw: unknown): Prefs {
  return prefsSchema.parse(raw ?? {}) as Prefs
}

/** Strict input for saving appearance changes; every field optional. */
export const appearanceInput = z
  .object({
    theme: z.enum(THEME_CHOICES),
    accent: z.enum(ACCENT_IDS as unknown as [string, ...string[]]),
    radius: z.enum(RADII),
    textSize: z.enum(TEXT_SIZES),
    reduceMotion: z.boolean(),
    reduceTransparency: z.boolean(),
    layout: z.enum(LAYOUT_CHOICES),
    shortcuts: z.boolean(),
    haptics: z.boolean(),
  })
  .partial()
  .strict()

/** Strict input for saving one device's dashboard. */
export const dashboardInput = (widgetIds: readonly [string, ...string[]]) =>
  z.object({
    device: z.enum(["phone", "desktop"]),
    order: z.array(z.enum(widgetIds)).max(50),
    hidden: z.array(z.enum(widgetIds)).max(50),
    // partialRecord: only the widgets whose width you changed (z.record with enum keys needs every key).
    sizes: z.partialRecord(z.enum(widgetIds), z.enum(WIDGET_SIZES)).default({}),
  })

export type AppearanceInput = z.input<typeof appearanceInput>

/** The <html> attributes that apply an appearance; shared by server render and live preview. */
export function appearanceAttributes(a: Appearance, resolvedTheme: string) {
  return {
    "data-theme": resolvedTheme,
    "data-theme-choice": a.theme,
    "data-accent": a.accent,
    "data-radius": a.radius,
    "data-text": a.textSize,
    "data-motion": a.reduceMotion ? "reduce" : "full",
    "data-transparency": a.reduceTransparency ? "reduce" : "full",
  } as const
}
