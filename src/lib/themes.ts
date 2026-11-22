// Theme registry. A theme is a set of CSS variables (src/app/themes.css,
// selected by `data-theme` on <html>) plus the metadata below. To add one:
// add an entry here, add its `:root[data-theme="<id>"]` block to themes.css,
// and it appears in Settings › Appearance and the command palette.

export type ThemeMode = "light" | "dark"

export type ThemeDef = {
  id: string
  label: string
  description: string
  mode: ThemeMode
  /** Frosted-glass panels (backdrop blur). Paper is solid. */
  glass: boolean
  /** What sits behind the panels: soft colour glows, today's nature photo, or nothing. */
  backdrop: "glow" | "photo" | "none"
  /** Colours for the small preview card in Settings. */
  preview: { background: string; panel: string; text: string; glow: string }
}

export const THEMES = [
  {
    id: "midnight",
    label: "Midnight",
    description: "Black glass with a soft glow of your accent colour.",
    mode: "dark",
    glass: true,
    backdrop: "glow",
    preview: { background: "#09090b", panel: "rgba(255,255,255,0.07)", text: "#fafafa", glow: "#4f46e5" },
  },
  {
    id: "aurora",
    label: "Aurora",
    description: "A deep night sky with slow-drifting colour behind frosted panels.",
    mode: "dark",
    glass: true,
    backdrop: "glow",
    preview: { background: "#0b1020", panel: "rgba(255,255,255,0.08)", text: "#f8fafc", glow: "#14b8a6" },
  },
  {
    id: "nature",
    label: "Nature",
    description: "Today's nature photo behind frosted glass, changing with the time of day.",
    mode: "dark",
    glass: true,
    backdrop: "photo",
    preview: { background: "#16301f", panel: "rgba(10,20,14,0.45)", text: "#f0fdf4", glow: "#4ade80" },
  },
  {
    id: "daylight",
    label: "Daylight",
    description: "Bright frosted glass over a soft morning sky.",
    mode: "light",
    glass: true,
    backdrop: "glow",
    preview: { background: "#f4f6fb", panel: "rgba(255,255,255,0.65)", text: "#18181b", glow: "#a5b4fc" },
  },
  {
    id: "paper",
    label: "Paper",
    description: "Solid, plain and quiet. No transparency, no glow.",
    mode: "light",
    glass: false,
    backdrop: "none",
    preview: { background: "#ffffff", panel: "#ffffff", text: "#18181b", glow: "#e4e4e7" },
  },
] as const satisfies readonly ThemeDef[]

export type ThemeId = (typeof THEMES)[number]["id"]
export const THEME_IDS = THEMES.map((t) => t.id) as readonly ThemeId[]

/** "system" follows the device: Daylight when it is light, Midnight when it is dark. */
export const THEME_CHOICES = ["system", ...THEME_IDS] as const
export type ThemeChoice = (typeof THEME_CHOICES)[number]
export const SYSTEM_THEMES = { light: "daylight", dark: "midnight" } as const satisfies Record<ThemeMode, ThemeId>

export function getTheme(id: string): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}

/** The theme to render on the server; "system" is settled by the pre-paint script. */
export function serverTheme(choice: ThemeChoice): ThemeDef {
  return getTheme(choice === "system" ? SYSTEM_THEMES.light : choice)
}

// Accents recolour the primary action, focus rings and the glow. Each has a
// light-mode and dark-mode step chosen to keep text on it at 4.5:1 or better.
export const ACCENTS = [
  { id: "indigo", label: "Indigo", swatch: "#4f46e5" },
  { id: "blue", label: "Blue", swatch: "#2563eb" },
  { id: "teal", label: "Teal", swatch: "#0f766e" },
  { id: "green", label: "Green", swatch: "#15803d" },
  { id: "amber", label: "Amber", swatch: "#b45309" },
  { id: "rose", label: "Rose", swatch: "#be123c" },
  { id: "violet", label: "Violet", swatch: "#7c3aed" },
  { id: "slate", label: "Slate", swatch: "#334155" },
] as const

export type AccentId = (typeof ACCENTS)[number]["id"]
export const ACCENT_IDS = ACCENTS.map((a) => a.id) as readonly AccentId[]
