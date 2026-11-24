"use client"

import { useOptimistic } from "react"
import { useRouter } from "next/navigation"
import { Lock } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { useAction } from "@/hooks/use-action"
import { FEATURE_GROUPS, FEATURES, type FeaturePreset } from "@/content/features"
import { isAvailable, isLocked, matchingPreset, resolveFeatures, type FeatureOverrides } from "@/lib/features"
import { cn } from "@/lib/utils"
import { applyFeaturePreset, setFeature } from "../actions"

const PRESETS: { id: FeaturePreset; label: string; hint: string }[] = [
  { id: "minimal", label: "Minimal", hint: "Plan, track and review. Nothing else." },
  { id: "balanced", label: "Recommended", hint: "Our suggested set, on by default. Switch off anything you don't use." },
  { id: "everything", label: "Everything", hint: "Every feature, including opt-in ones." },
]

export function FeatureSettings({ overrides }: { overrides: FeatureOverrides }) {
  const [optimistic, setOptimistic] = useOptimistic(overrides, (state: FeatureOverrides, patch: FeatureOverrides) => ({ ...state, ...patch }))
  const { pending, run } = useAction()
  const router = useRouter()
  const enabled = new Set(resolveFeatures(optimistic))
  const preset = matchingPreset(optimistic)

  function toggle(key: string, on: boolean) {
    run(async () => {
      setOptimistic({ [key]: on })
      return setFeature(key, on)
    })
  }

  async function choosePreset(id: FeaturePreset) {
    const ok = await run(() => applyFeaturePreset(id), "Features updated")
    if (ok) router.refresh()
  }

  const upcoming = FEATURES.filter((f) => !isAvailable(f))

  return (
    <div className="grid gap-8">
      <section aria-labelledby="preset-h" className="grid gap-3">
        <div>
          <h2 id="preset-h" className="text-base font-semibold">Start from a preset</h2>
          <p className="text-sm text-muted-foreground">Then fine-tune below. Switching a feature off hides it everywhere but never deletes its data.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={pending}
              aria-pressed={preset === p.id}
              onClick={() => choosePreset(p.id)}
              className={cn(
                "glass-surface rounded-xl border bg-card p-4 text-left transition-all hover:-translate-y-0.5 disabled:opacity-60",
                preset === p.id ? "border-primary ring-2 ring-primary/40" : "border-border",
              )}
            >
              <p className="font-medium">{p.label}</p>
              <p className="text-xs text-muted-foreground">{p.hint}</p>
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {FEATURE_GROUPS.map((group) => {
          const features = FEATURES.filter((f) => f.group === group && isAvailable(f))
          if (features.length === 0) return null
          return (
            <section key={group} aria-labelledby={`fg-${group}`} className="glass-surface rounded-xl border border-border bg-card p-2">
              <h3 id={`fg-${group}`} className="px-3 pt-2 pb-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                {group}
              </h3>
              <ul>
                {features.map((f) => {
                  const locked = isLocked(f)
                  return (
                    <li key={f.key}>
                      <label className={cn("flex items-center gap-4 rounded-lg px-3 py-3", !locked && "cursor-pointer hover:bg-muted/60")}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{f.label}</span>
                          <span className="block text-xs text-muted-foreground">{f.description}</span>
                        </span>
                        {locked ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Lock className="size-3" />
                            Always on
                          </span>
                        ) : (
                          <Switch checked={enabled.has(f.key)} onCheckedChange={(on) => toggle(f.key, on)} aria-label={f.label} />
                        )}
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>

      {upcoming.length > 0 && (
        <details className="group rounded-xl border border-dashed border-border p-4">
          <summary className="cursor-pointer text-sm font-medium">
            Coming next <span className="text-muted-foreground">· {upcoming.length} features on the roadmap</span>
          </summary>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {upcoming.map((f) => (
              <li key={f.key} className="flex items-start gap-3 text-sm">
                <span className="mt-0.5 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">S{f.subplan}</span>
                <span>
                  <span className="block font-medium">{f.label}</span>
                  <span className="block text-xs text-muted-foreground">{f.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
