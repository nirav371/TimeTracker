"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check } from "lucide-react"
import { useShell } from "@/components/layout/shell"
import { Switch } from "@/components/ui/switch"
import { useAction } from "@/hooks/use-action"
import { applyAppearance } from "@/lib/appearance-client"
import { LAYOUT_CHOICES } from "@/lib/layout"
import { RADII, TEXT_SIZES, type Appearance } from "@/lib/prefs"
import { ACCENTS, getTheme, SYSTEM_THEMES, THEMES, type ThemeChoice, type ThemeDef } from "@/lib/themes"
import { cn } from "@/lib/utils"
import { updateAppearance } from "../actions"

const RADIUS_LABEL: Record<(typeof RADII)[number], string> = { sharp: "Sharp", default: "Soft", round: "Round" }
const TEXT_LABEL: Record<(typeof TEXT_SIZES)[number], string> = { small: "Small", default: "Default", large: "Large" }
const LAYOUT_LABEL: Record<(typeof LAYOUT_CHOICES)[number], string> = { auto: "Match my device", phone: "Phone", desktop: "Desktop" }

function ThemePreview({ theme }: { theme: ThemeDef }) {
  const p = theme.preview
  return (
    <div
      aria-hidden
      // Each theme's real scene (themes.css); Nature's is a photo, so it gets a hint of one.
      className={cn("relative h-24 overflow-hidden rounded-lg", theme.backdrop !== "photo" && `scene-${theme.id}`)}
      style={
        theme.backdrop === "photo"
          ? { backgroundColor: p.background, backgroundImage: `radial-gradient(120% 90% at 15% 0%, ${p.glow}66, transparent 60%), linear-gradient(180deg, #1e3a2a, #0f1f17)` }
          : undefined
      }
    >
      <div
        className="absolute inset-x-3 top-3 bottom-3 z-10 flex gap-2 rounded-md p-2"
        style={{ background: p.panel, border: `1px solid ${theme.mode === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)"}`, backdropFilter: theme.glass ? "blur(6px)" : undefined }}
      >
        <div className="w-1/4 space-y-1.5">
          <div className="h-1.5 w-full rounded-full" style={{ background: p.text, opacity: 0.7 }} />
          <div className="h-1.5 w-3/4 rounded-full" style={{ background: p.text, opacity: 0.35 }} />
          <div className="h-1.5 w-2/3 rounded-full" style={{ background: p.text, opacity: 0.35 }} />
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="h-2 w-1/2 rounded-full" style={{ background: p.text, opacity: 0.85 }} />
          <div className="h-6 rounded" style={{ background: p.glow, opacity: 0.85 }} />
          <div className="h-1.5 w-5/6 rounded-full" style={{ background: p.text, opacity: 0.3 }} />
        </div>
      </div>
    </div>
  )
}

function SystemPreview() {
  return (
    <div aria-hidden className="grid h-24 grid-cols-2 overflow-hidden rounded-lg">
      <ThemePreview theme={getTheme(SYSTEM_THEMES.light)} />
      <ThemePreview theme={getTheme(SYSTEM_THEMES.dark)} />
    </div>
  )
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div role="radiogroup" aria-label={label} className="inline-flex w-fit rounded-lg bg-muted p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-md px-3.5 py-1.5 text-sm text-muted-foreground transition-colors",
              value === o.value && "bg-background text-foreground shadow-sm",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function AppearanceSettings({ appearance }: { appearance: Appearance }) {
  const [form, setForm] = useState(appearance)
  const { setTheme, layout } = useShell()
  const { run } = useAction()
  const router = useRouter()

  function change(patch: Partial<Appearance>) {
    setForm((f) => ({ ...f, ...patch }))
    if (patch.theme) {
      setTheme(patch.theme) // also saves
      return
    }
    if (patch.layout || patch.shortcuts !== undefined || patch.haptics !== undefined) {
      // The server renders a different design, so reload it once saved.
      run(async () => {
        const result = await updateAppearance(patch)
        if (result.ok) router.refresh()
        return result
      })
      return
    }
    applyAppearance(patch)
    run(() => updateAppearance(patch))
  }

  const choices: { id: ThemeChoice; label: string; description: string }[] = [
    { id: "system", label: "Match my device", description: "Daylight by day, Midnight by night, following your device." },
    ...THEMES.map((t) => ({ id: t.id as ThemeChoice, label: t.label, description: t.description })),
  ]

  return (
    <div className="grid gap-8">
      <section aria-labelledby="theme-h" className="grid gap-3">
        <div>
          <h2 id="theme-h" className="text-base font-semibold">Theme</h2>
          <p className="text-sm text-muted-foreground">Saved to your account, so every device opens the same way.</p>
        </div>
        <div role="radiogroup" aria-labelledby="theme-h" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {choices.map((c) => {
            const selected = form.theme === c.id
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => change({ theme: c.id })}
                className={cn(
                  "glass-surface grid gap-3 rounded-xl border bg-card p-3 text-left transition-all hover:-translate-y-0.5",
                  selected ? "border-primary ring-2 ring-primary/40" : "border-border",
                )}
              >
                {c.id === "system" ? <SystemPreview /> : <ThemePreview theme={getTheme(c.id)} />}
                <div className="flex items-start gap-2 px-0.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{c.label}</p>
                    <p className="text-xs text-muted-foreground">{c.description}</p>
                  </div>
                  {selected && (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="accent-h" className="grid gap-3">
        <div>
          <h2 id="accent-h" className="text-base font-semibold">Accent colour</h2>
          <p className="text-sm text-muted-foreground">Used sparingly: your main buttons, focus rings, the current-time line and the theme glow.</p>
        </div>
        <div role="radiogroup" aria-labelledby="accent-h" className="flex flex-wrap gap-3">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={form.accent === a.id}
              aria-label={a.label}
              title={a.label}
              onClick={() => change({ accent: a.id })}
              className={cn(
                "flex size-10 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition-transform hover:scale-105",
                form.accent === a.id && "ring-2 ring-foreground",
              )}
              style={{ backgroundColor: a.swatch }}
            >
              {form.accent === a.id && <Check className="size-4 text-white" strokeWidth={3} />}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="layout-h" className="grid gap-3">
        <div>
          <h2 id="layout-h" className="text-base font-semibold">Layout</h2>
          <p className="text-sm text-muted-foreground">
            Phones get a thumb-first design with bottom sheets; computers and tablets get the desktop design. You are using the {layout} design now.
          </p>
        </div>
        <Segmented label="Design" value={form.layout} options={LAYOUT_CHOICES.map((l) => ({ value: l, label: LAYOUT_LABEL[l] }))} onChange={(l) => change({ layout: l })} />
      </section>

      <section aria-label="Shape and size" className="flex flex-wrap gap-8">
        <Segmented label="Corners" value={form.radius} options={RADII.map((r) => ({ value: r, label: RADIUS_LABEL[r] }))} onChange={(radius) => change({ radius })} />
        <Segmented label="Text size" value={form.textSize} options={TEXT_SIZES.map((t) => ({ value: t, label: TEXT_LABEL[t] }))} onChange={(textSize) => change({ textSize })} />
      </section>

      <section aria-labelledby="comfort-h" className="grid gap-3">
        <h2 id="comfort-h" className="text-base font-semibold">Comfort</h2>
        <label className="flex max-w-xl items-start justify-between gap-6">
          <span>
            <span className="block text-sm font-medium">Reduce motion</span>
            <span className="block text-xs text-muted-foreground">Turns off animations and the drifting Aurora glow.</span>
          </span>
          <Switch checked={form.reduceMotion} onCheckedChange={(reduceMotion) => change({ reduceMotion })} aria-label="Reduce motion" />
        </label>
        <label className="flex max-w-xl items-start justify-between gap-6">
          <span>
            <span className="block text-sm font-medium">Reduce transparency</span>
            <span className="block text-xs text-muted-foreground">Makes glass panels solid for maximum readability and less GPU work.</span>
          </span>
          <Switch checked={form.reduceTransparency} onCheckedChange={(reduceTransparency) => change({ reduceTransparency })} aria-label="Reduce transparency" />
        </label>
        <label className="flex max-w-xl items-start justify-between gap-6">
          <span>
            <span className="block text-sm font-medium">Keyboard shortcuts</span>
            <span className="block text-xs text-muted-foreground">
              Single keys on the desktop design, like C to capture or G then T for Today (press ? to see them all). Turn off if they get in the way of a screen reader or voice control.
            </span>
          </span>
          <Switch checked={form.shortcuts} onCheckedChange={(shortcuts) => change({ shortcuts })} aria-label="Keyboard shortcuts" />
        </label>
        <label className="flex max-w-xl items-start justify-between gap-6">
          <span>
            <span className="block text-sm font-medium">Vibration</span>
            <span className="block text-xs text-muted-foreground">A light tap on the phone when you check off a habit, swipe a task or finish a focus session. Phones that can&apos;t vibrate ignore it.</span>
          </span>
          <Switch checked={form.haptics} onCheckedChange={(haptics) => change({ haptics })} aria-label="Vibration" />
        </label>
      </section>
    </div>
  )
}
