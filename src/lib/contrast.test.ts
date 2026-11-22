import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { ACCENTS, THEMES } from "./themes"

// WCAG 1.4.3 contrast for every theme × accent, computed from the real CSS
// tokens. Glass surfaces are translucent, so they are blended over the theme
// background first (the backdrop glow or photo is not modelled; its overlay
// keeps the backdrop close to the background colour).

type Rgba = { r: number; g: number; b: number; a: number }

function blocks(file: string): Map<string, Record<string, string>> {
  const css = fs.readFileSync(path.resolve(file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
  const out = new Map<string, Record<string, string>>()
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const vars = Object.fromEntries([...m[2].matchAll(/--([\w-]+):\s*([^;]+);/g)].map((v) => [v[1], v[2].trim()]))
    for (const sel of m[1].split(",").map((s) => s.trim())) out.set(sel, { ...out.get(sel), ...vars })
  }
  return out
}

function oklch(value: string): Rgba {
  const m = value.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)/)
  if (!m) throw new Error(`Not an oklch() colour: ${value}`)
  const [L, C, H, A] = [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])]
  const a = C * Math.cos((H * Math.PI) / 180)
  const b = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const lin = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s]
  const [r, g, bl] = lin.map((c) => {
    const v = Math.min(1, Math.max(0, c))
    return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
  })
  return { r, g, b: bl, a: A }
}

/** Browsers composite in gamma-encoded sRGB. */
const over = (top: Rgba, bottom: Rgba): Rgba => ({
  r: top.r * top.a + bottom.r * (1 - top.a),
  g: top.g * top.a + bottom.g * (1 - top.a),
  b: top.b * top.a + bottom.b * (1 - top.a),
  a: 1,
})

function luminance({ r, g, b }: Rgba) {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function ratio(fg: Rgba, bg: Rgba) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const globals = blocks("src/app/globals.css")
const themes = blocks("src/app/themes.css")

function tokens(themeId: string, accentId: string, mode: "light" | "dark") {
  const accent = mode === "dark" ? `:root.dark[data-accent="${accentId}"]` : `:root[data-accent="${accentId}"]`
  return { ...globals.get(":root"), ...(mode === "dark" ? globals.get(".dark") : {}), ...themes.get(`:root[data-theme="${themeId}"]`), ...themes.get(accent) } as Record<string, string>
}

describe("contrast (WCAG AA)", () => {
  it("measures known pairs correctly", () => {
    expect(ratio(oklch("oklch(1 0 0)"), oklch("oklch(0 0 0)"))).toBeCloseTo(21, 0)
    expect(ratio(oklch("oklch(0.6 0 0)"), oklch("oklch(1 0 0)"))).toBeLessThan(4.5) // #777-ish grey on white fails
    expect(ratio(oklch("oklch(1 0 0 / 0.5)"), oklch("oklch(0 0 0)"))).toBeCloseTo(21, 0) // a direct ratio ignores alpha, hence blending
    expect(luminance(over(oklch("oklch(1 0 0 / 0.5)"), oklch("oklch(0 0 0)")))).toBeCloseTo(0.214, 2) // 50% white over black
  })

  for (const theme of THEMES) {
    it(`${theme.label}: text on background, cards and popovers is at least 4.5:1`, () => {
      const t = tokens(theme.id, "indigo", theme.mode)
      const bg = oklch(t.background)
      const card = over(oklch(t.card), bg)
      const popover = over(oklch(t.popover), bg)
      const checks: [string, Rgba, Rgba][] = [
        ["foreground / background", oklch(t.foreground), bg],
        ["card text / card", oklch(t["card-foreground"]), card],
        ["muted text / background", oklch(t["muted-foreground"]), bg],
        ["muted text / card", oklch(t["muted-foreground"]), card],
        ["popover text / popover", oklch(t["popover-foreground"]), popover],
        ["muted text / popover", oklch(t["muted-foreground"]), popover],
      ]
      for (const [name, fg, b] of checks) expect(ratio(fg, b), `${theme.id}: ${name}`).toBeGreaterThanOrEqual(4.5)
    })

    it(`${theme.label}: every accent keeps button text readable and stays visible`, () => {
      for (const accent of ACCENTS) {
        const t = tokens(theme.id, accent.id, theme.mode)
        const card = over(oklch(t.card), oklch(t.background))
        const primary = oklch(t.primary)
        // Text on primary buttons.
        expect(ratio(oklch(t["primary-foreground"]), primary), `${theme.id}/${accent.id}: button text`).toBeGreaterThanOrEqual(4.5)
        // Accent used for icons, focus rings and bold links: 3:1 (WCAG 1.4.11).
        expect(ratio(primary, card), `${theme.id}/${accent.id}: accent on card`).toBeGreaterThanOrEqual(3)
      }
    })
  }
})
