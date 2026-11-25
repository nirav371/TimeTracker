"use server"

// Server actions for the UI: thin wrappers over ./commands.ts.

import type { z } from "zod"
import { runCommand } from "@/lib/commands"
import type { Layout } from "@/lib/layout"
import type { AppearanceInput, DashboardLayout, MoneyPrefs } from "@/lib/prefs"
import type { FeaturePreset } from "@/content/features"
import * as commands from "./commands"
import type { CategoryInput } from "./commands"

export async function updateSettings(input: z.input<typeof commands.settingsInput>) {
  return runCommand(commands.updateSettings, input)
}

/** Switch one feature on or off. Its data is never touched. */
export async function setFeature(key: string, on: boolean) {
  return runCommand(commands.setFeature, { key, on })
}

export async function applyFeaturePreset(preset: FeaturePreset) {
  return runCommand(commands.applyFeaturePreset, { preset })
}

/** Merge appearance changes into prefs.appearance, keeping every other preference. */
export async function updateAppearance(input: AppearanceInput) {
  return runCommand(commands.updateAppearance, input)
}

export async function updateDashboard(layout: DashboardLayout & { device: Layout }) {
  return runCommand(commands.updateDashboard, layout)
}

export async function createCategory(input: CategoryInput) {
  return runCommand(commands.createCategory, input)
}

export async function updateCategory(categoryId: string, input: CategoryInput) {
  return runCommand(commands.updateCategory, { ...input, id: categoryId })
}

export async function setCategoryArchived(categoryId: string, archived: boolean) {
  return runCommand(commands.setCategoryArchived, { id: categoryId, archived })
}

/** Swaps sort order with the neighbour above (-1) or below (+1). */
export async function moveCategory(categoryId: string, direction: -1 | 1) {
  return runCommand(commands.moveCategory, { id: categoryId, direction })
}

export async function deleteCategory(categoryId: string) {
  return runCommand(commands.deleteCategory, { id: categoryId })
}

export async function reorderCategories(ids: string[]) {
  return runCommand(commands.reorderCategories, { ids })
}

export async function updateMoney(input: MoneyPrefs) {
  return runCommand(commands.updateMoney, input)
}

/** Ends the first-visit welcome so Today opens normally from now on. */
export async function completeWelcome() {
  return runCommand(commands.completeWelcome, {})
}
