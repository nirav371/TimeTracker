import { z } from "zod"
import { ACCENT_IDS, THEME_CHOICES } from "./themes"
import { QUOTE_SOURCES, type QuoteSource } from "./quotes"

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
  })
  .catch(DEFAULT_APPEARANCE)

/** Dashboard layout: widget order and the widgets you hid. New widgets appear automatically. */
export type DashboardLayout = { order: string[]; hidden: string[] }
export const DEFAULT_DASHBOARD: DashboardLayout = { order: [], hidden: [] }

const idList = z.array(z.string().max(40)).max(50).catch([])
const dashboardSchema = z.object({ order: idList, hidden: idList }).catch(DEFAULT_DASHBOARD)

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

// Each group carries its own .catch(), so a missing or broken group falls back
// on its own and never resets the others.
const prefsSchema = z
  .object({ appearance: appearanceSchema, dashboard: dashboardSchema, quotes: quotesSchema })
  .catch({ appearance: DEFAULT_APPEARANCE, dashboard: DEFAULT_DASHBOARD, quotes: DEFAULT_QUOTES })

export type Appearance = typeof DEFAULT_APPEARANCE
export type Prefs = { appearance: Appearance; dashboard: DashboardLayout; quotes: QuotePrefs }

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
  })
  .partial()
  .strict()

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
