import { FEATURE_KEYS, FEATURE_PRESETS, FEATURES, type Feature, type FeatureKey, type FeaturePreset } from "@/content/features"

// Runtime view of the feature catalogue (src/content/features.ts). Safe to
// import on the client. A feature is usable when its subplan has shipped;
// whether it is on comes from your overrides, falling back to its default.

/** The latest roadmap subplan that has shipped (docs/roadmap.md). Bump it as subplans land. */
export const SHIPPED_SUBPLAN = 10.5

export function isAvailable(feature: Pick<Feature, "subplan">): boolean {
  return feature.subplan <= SHIPPED_SUBPLAN
}

export function isLocked(feature: Feature): boolean {
  return "locked" in feature && feature.locked === true
}

export type FeatureOverrides = Partial<Record<string, unknown>>

/** Keys of features that are available and switched on. Locked features are always on. */
export function resolveFeatures(overrides: FeatureOverrides): FeatureKey[] {
  return FEATURES.filter((f: Feature) => {
    if (!isAvailable(f)) return false
    if (isLocked(f)) return true
    const value = overrides[f.key]
    return typeof value === "boolean" ? value : f.defaultOn
  }).map((f) => f.key as FeatureKey)
}

/** The full override map that makes exactly the preset's features on. */
export function presetOverrides(preset: FeaturePreset): Record<FeatureKey, boolean> {
  const on = new Set<string>(FEATURE_PRESETS[preset])
  return Object.fromEntries(FEATURE_KEYS.map((k) => [k, on.has(k)])) as Record<FeatureKey, boolean>
}

/** Which preset the current overrides match among available features, if any. */
export function matchingPreset(overrides: FeatureOverrides): FeaturePreset | null {
  const current = new Set(resolveFeatures(overrides))
  for (const preset of Object.keys(FEATURE_PRESETS) as FeaturePreset[]) {
    const wanted = new Set(resolveFeatures(presetOverrides(preset)))
    if (wanted.size === current.size && [...wanted].every((k) => current.has(k))) return preset
  }
  return null
}

export function featureLabel(key: string): string {
  return FEATURES.find((f) => f.key === key)?.label ?? key
}
