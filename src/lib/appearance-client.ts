"use client"

import type { Appearance } from "./prefs"
import { getTheme, SYSTEM_THEMES, type ThemeChoice } from "./themes"

function resolve(choice: ThemeChoice): string {
  if (choice !== "system") return choice
  return matchMedia("(prefers-color-scheme: dark)").matches ? SYSTEM_THEMES.dark : SYSTEM_THEMES.light
}

/**
 * Applies appearance changes to <html> right away (optimistic preview).
 * The server action saves them; the next render confirms the same attributes.
 */
export function applyAppearance(changes: Partial<Appearance>) {
  const h = document.documentElement
  if (changes.theme) {
    const resolved = resolve(changes.theme)
    h.dataset.themeChoice = changes.theme
    h.dataset.theme = resolved
    h.classList.toggle("dark", getTheme(resolved).mode === "dark")
  }
  if (changes.accent) h.dataset.accent = changes.accent
  if (changes.radius) h.dataset.radius = changes.radius
  if (changes.textSize) h.dataset.text = changes.textSize
  if (changes.reduceMotion !== undefined) h.dataset.motion = changes.reduceMotion ? "reduce" : "full"
  if (changes.reduceTransparency !== undefined) h.dataset.transparency = changes.reduceTransparency ? "reduce" : "full"
}
