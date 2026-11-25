"use client"

import { useSyncExternalStore, type ReactNode } from "react"
import {
  CalendarDays,
  ChartColumn,
  Check,
  Clock,
  Inbox,
  Layers,
  Leaf,
  MessageCircle,
  Plus,
  Route,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Timer,
  type LucideIcon,
} from "lucide-react"
import { Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { FEATURE_PRESETS, FEATURES, type FeatureKey, type FeaturePreset } from "@/content/features"
import type { Layout } from "@/lib/layout"
import { getTheme, THEMES, type ThemeChoice } from "@/lib/themes"
import { formatTime } from "@/lib/time"
import { cn } from "@/lib/utils"
import { daySpan, hourLabel, presetContents } from "@/lib/welcome"
import { SystemPreview, ThemePreview } from "./theme-preview"

// The bodies of the welcome's steps. The frame around them (title, progress,
// buttons) is in ./welcome-flow.tsx; these only show and edit values.

const tile = "rounded-xl border border-border bg-background/30"
const iconTile = "flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary"

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-block min-w-6 rounded-md border border-border bg-muted px-1.5 py-0.5 text-center font-sans text-xs text-foreground">{children}</kbd>
  )
}

const subscribeNever = () => () => {}

/** This device's timezone, or null while rendering on the server. */
function useDeviceTimeZone(): string | null {
  return useSyncExternalStore(
    subscribeNever,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  )
}

type TileItem = { key: string; icon: LucideIcon; title: string; text: ReactNode }

/** Icon tiles: a two-column grid on the desktop, one compact list on the phone so the next button stays close. */
function Tiles({ layout, items }: { layout: Layout; items: TileItem[] }) {
  const desktop = layout === "desktop"
  return (
    <ul className={desktop ? "grid grid-cols-2 gap-3" : cn(tile, "divide-y divide-border")}>
      {items.map((t) => (
        <li key={t.key} className={cn("flex items-start gap-3", desktop ? cn(tile, "p-4") : "px-4 py-3")}>
          <span className={iconTile}>
            <t.icon className="size-[18px]" aria-hidden />
          </span>
          <span className="grid gap-0.5">
            <span className="font-medium">{t.title}</span>
            <span className="text-sm text-muted-foreground">{t.text}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

// ── Welcome ────────────────────────────────────────────────────────────────

const PILLARS: TileItem[] = [
  {
    icon: CalendarDays,
    key: "Plan",
    title: "Plan",
    text: "Tasks, a Top 3 and a time for each, so the day has a shape.",
  },
  {
    icon: Timer,
    key: "Do",
    title: "Do",
    text: "Focus sessions, routines and a time log that shows where the hours went.",
  },
  {
    icon: Sprout,
    key: "Grow",
    title: "Grow",
    text: "Habits that get easier, guided paths and a calm end to the day.",
  },
  {
    icon: ChartColumn,
    key: "Understand",
    title: "Understand",
    text: "Insights from your own data, and the research behind each feature.",
  },
]

export function HelloStep({ layout }: { layout: Layout }) {
  return (
    <div className="grid gap-6">
      <Tiles layout={layout} items={PILLARS} />
      <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-4" aria-hidden /> About a minute
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check className="size-4" aria-hidden /> Every step can be skipped
        </span>
      </p>
    </div>
  )
}

// ── Your day ───────────────────────────────────────────────────────────────

export type DayValue = {
  timezone: string
  dayStartHour: number
  dayEndHour: number
}

const HOURS = Array.from({ length: 25 }, (_, h) => h)

export function DayStep({ value, onChange, timezones }: { value: DayValue; onChange: (v: DayValue) => void; timezones: string[] }) {
  const device = useDeviceTimeZone()
  const span = daySpan(value.dayStartHour, value.dayEndHour)
  const now = new Date()
  // Two zone names can mean the same clock (Asia/Calcutta and Asia/Kolkata), so compare the time they show.
  const matches = device !== null && formatTime(now, device) === formatTime(now, value.timezone)
  const options = device && !timezones.includes(device) ? [...timezones, device].sort() : timezones
  const set = (patch: Partial<DayValue>) => onChange({ ...value, ...patch })

  return (
    <div className="grid gap-7">
      <div className="grid gap-2">
        <Label htmlFor="welcome-tz">Timezone</Label>
        <NativeSelect id="welcome-tz" className="w-full" value={value.timezone} onChange={(e) => set({ timezone: e.target.value })}>
          {options.map((tz) => (
            <NativeSelectOption key={tz} value={tz}>
              {tz.replaceAll("_", " ")}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {device && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground" aria-live="polite">
            <span>It&apos;s {formatTime(now, value.timezone)} there now.</span>
            {matches ? (
              <span className="inline-flex items-center gap-1 text-foreground">
                <Check className="size-4 text-primary" aria-hidden /> Matches this device
              </span>
            ) : (
              <button type="button" className="font-medium text-primary underline-offset-4 hover:underline" onClick={() => set({ timezone: device })}>
                Use this device&apos;s: {device.replaceAll("_", " ")}
              </button>
            )}
          </p>
        )}
      </div>

      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">Your day usually runs</legend>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From" htmlFor="welcome-start">
            <NativeSelect id="welcome-start" className="w-full" value={value.dayStartHour} onChange={(e) => set({ dayStartHour: Number(e.target.value) })}>
              {HOURS.slice(0, 24).map((h) => (
                <NativeSelectOption key={h} value={h}>
                  {hourLabel(h)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Until" htmlFor="welcome-end">
            <NativeSelect id="welcome-end" className="w-full" value={value.dayEndHour} onChange={(e) => set({ dayEndHour: Number(e.target.value) })}>
              {HOURS.slice(1).map((h) => (
                <NativeSelectOption key={h} value={h}>
                  {hourLabel(h)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <div aria-hidden className="grid gap-1.5 pt-1">
          <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
            {span && (
              <div
                className="absolute inset-y-0 rounded-full bg-primary transition-all duration-300"
                style={{ left: `${span.left}%`, width: `${span.width}%` }}
              />
            )}
          </div>
          <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
            {[0, 6, 12, 18, 24].map((h) => (
              <span key={h}>{hourLabel(h)}</span>
            ))}
          </div>
        </div>
        <p className={cn("text-sm", span ? "text-muted-foreground" : "font-medium text-destructive")} aria-live="polite">
          {span ? `${span.hours} hours. The planner and the day ribbon on Today show these hours.` : "Your day needs to end after it starts."}
        </p>
      </fieldset>
    </div>
  )
}

// ── Look ───────────────────────────────────────────────────────────────────

const THEME_CHOICES: { id: ThemeChoice; label: string; description: string }[] = [
  {
    id: "system",
    label: "Match my device",
    description: "Daylight by day, Midnight by night, following your device.",
  },
  ...THEMES.map((t) => ({
    id: t.id as ThemeChoice,
    label: t.label,
    description: t.description,
  })),
]

/** Native radios, so arrow keys move between themes and each one previews as you go. */
export function LookStep({ value, onPick, layout }: { value: ThemeChoice; onPick: (choice: ThemeChoice) => void; layout: Layout }) {
  const current = THEME_CHOICES.find((c) => c.id === value)
  return (
    <div className="grid gap-4">
      <fieldset className={cn("grid gap-3", layout === "desktop" ? "grid-cols-3" : "grid-cols-2")}>
        <legend className="sr-only">Theme</legend>
        {THEME_CHOICES.map((c) => (
          <label
            key={c.id}
            className={cn(
              tile,
              "relative grid cursor-pointer gap-2 p-2 transition-all hover:-translate-y-0.5",
              "has-[input:checked]:border-primary has-[input:checked]:ring-2 has-[input:checked]:ring-primary/40 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
            )}
          >
            <input type="radio" name="welcome-theme" value={c.id} checked={value === c.id} onChange={() => onPick(c.id)} className="sr-only" />
            {c.id === "system" ? <SystemPreview className="h-20" /> : <ThemePreview theme={getTheme(c.id)} className="h-20" />}
            <span className="flex items-center gap-2 px-1 pb-0.5">
              <span className="flex-1 text-sm font-medium">{c.label}</span>
              {value === c.id && (
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
              )}
            </span>
          </label>
        ))}
      </fieldset>
      <p className="min-h-10 text-sm text-muted-foreground" aria-live="polite">
        {current && (
          <>
            <span className="font-medium text-foreground">{current.label}:</span> {current.description}
          </>
        )}
      </p>
    </div>
  )
}

// ── Features ───────────────────────────────────────────────────────────────

// The features that start off, mid-sentence: "value of time", "weekly WOOP plan" (acronyms keep their capitals).
const EXTRAS = FEATURES.filter((f) => !f.defaultOn).map((f) => f.label[0].toLowerCase() + f.label.slice(1))

/** A preset, or "keep" for a set you've already adjusted yourself (shown only then). */
export type PresetChoice = FeaturePreset | "keep"

export const PRESET_INFO: Record<PresetChoice, { label: string; icon: LucideIcon; description: string }> = {
  keep: {
    label: "My current set",
    icon: SlidersHorizontal,
    description: "The features you've switched on and off yourself, unchanged.",
  },
  balanced: {
    label: "Recommended",
    icon: Star,
    description: "What most people find helpful. Switch off anything you don't use.",
  },
  minimal: {
    label: "Minimal",
    icon: Leaf,
    description: "Just the essentials: plan, track your time, focus, habits and a review.",
  },
  everything: {
    label: "Everything",
    icon: Layers,
    description: `Recommended, plus ${EXTRAS.join(" and ")}.`,
  },
}
export function FeaturesStep({ value, onChange, custom, why }: { value: PresetChoice; onChange: (p: PresetChoice) => void; custom: boolean; why?: ReactNode }) {
  const order: PresetChoice[] = custom ? ["keep", "balanced", "minimal", "everything"] : ["balanced", "minimal", "everything"]
  return (
    <div className="grid gap-4">
      <fieldset className="grid gap-3">
        <legend className="sr-only">How much to switch on</legend>
        {order.map((key) => {
          const info = PRESET_INFO[key]
          return (
            <label
              key={key}
              className={cn(
                tile,
                "flex cursor-pointer items-start gap-4 p-4 transition-colors hover:bg-accent/40",
                "has-[input:checked]:border-primary has-[input:checked]:bg-primary/10 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
              )}
            >
              <input type="radio" name="welcome-preset" value={key} checked={value === key} onChange={() => onChange(key)} className="sr-only" />
              <span className={iconTile}>
                <info.icon className="size-[18px]" aria-hidden />
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {info.label}
                  {key === "balanced" && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">Suggested</span>}
                </span>
                <span className="text-sm text-muted-foreground">{info.description}</span>
                {key !== "keep" && <span className="text-xs text-muted-foreground tabular-nums">{FEATURE_PRESETS[key].length} features</span>}
              </span>
              <span
                aria-hidden
                className={cn(
                  "mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                  value === key ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50",
                )}
              >
                {value === key && <Check className="size-3" strokeWidth={3} />}
              </span>
            </label>
          )
        })}
      </fieldset>
      {value !== "keep" && (
        <details className={cn(tile, "group p-4")}>
          <summary className="cursor-pointer text-sm font-medium marker:text-muted-foreground">What {PRESET_INFO[value].label} includes</summary>
          <div className="mt-4 grid gap-3">
            {presetContents(value).map((g) => (
              <div key={g.group} className="grid gap-1.5">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{g.group}</p>
                <ul className="flex flex-wrap gap-1.5">
                  {g.labels.map((label) => (
                    <li key={label} className="rounded-full bg-muted px-2.5 py-1 text-xs">
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      )}
      {why && <div className="flex">{why}</div>}
    </div>
  )
}

// ── First note ─────────────────────────────────────────────────────────────

const EXAMPLES = ["Call the dentist", "Book train tickets", "Buy coffee beans", "Reply to the landlord"]

export function CaptureStep({
  value,
  onChange,
  saved,
  layout,
  shortcuts,
  why,
}: {
  value: string
  onChange: (v: string) => void
  saved: string | null
  layout: Layout
  shortcuts: boolean
  why?: ReactNode
}) {
  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="welcome-capture">Something to remember</Label>
        <Input
          id="welcome-capture"
          className="h-11 text-base"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. call the dentist"
          autoComplete="off"
          enterKeyHint="done"
        />
        <div role="group" aria-label="Examples" className="flex flex-wrap gap-2 pt-1">
          {EXAMPLES.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => onChange(e)}
              className="rounded-full border border-border bg-background/30 px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {e}
            </button>
          ))}
        </div>
      </div>
      {saved && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Check className="size-4 text-primary" aria-hidden /> &ldquo;{saved}
          &rdquo; is waiting in your inbox.
        </p>
      )}
      <div className={cn(tile, "flex items-start gap-3 border-dashed p-4 text-sm text-muted-foreground")}>
        <Inbox className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          {layout === "phone" ? (
            <>
              Later, tap <Plus className="inline size-4 align-text-bottom text-foreground" aria-label="the plus button" /> at the bottom of any page.
            </>
          ) : shortcuts ? (
            <>
              Later, press <Kbd>C</Kbd> on any page.
            </>
          ) : (
            <>Later, use Capture in the sidebar on any page.</>
          )}{" "}
          Sort the inbox whenever it suits you.
        </p>
      </div>
      {why && <div className="flex">{why}</div>}
    </div>
  )
}

// ── Ready ──────────────────────────────────────────────────────────────────

export function DoneStep({
  enabled,
  layout,
  shortcuts,
  onPaths,
  pending,
}: {
  enabled: readonly string[]
  layout: Layout
  shortcuts: boolean
  onPaths: () => void
  pending: boolean
}) {
  const keys = layout === "desktop" && shortcuts
  const tiles: (Omit<TileItem, "key"> & { feature: FeatureKey })[] = [
    {
      feature: "dashboard",
      icon: Sun,
      title: "Today",
      text: "Your plan, habits and the Guide's next step, together.",
    },
    {
      feature: "capture",
      icon: Inbox,
      title: "Capture",
      text:
        layout === "phone" ? (
          "Tap + at the bottom of any page."
        ) : keys ? (
          <>
            Press <Kbd>C</Kbd> on any page.
          </>
        ) : (
          "Capture sits in the sidebar."
        ),
    },
    {
      feature: "focus",
      icon: Timer,
      title: "Focus",
      text: "Start a session; it counts as tracked time.",
    },
    {
      feature: "habits",
      icon: Sparkles,
      title: "Habits",
      text: "Check them off and watch them get easier.",
    },
    {
      feature: "assistant",
      icon: MessageCircle,
      title: "Assistant",
      text: "Ask or tell in your own words, once an API key is added.",
    },
    {
      feature: "dashboard",
      icon: Settings2,
      title: "Settings",
      text: "Every feature, theme and hour can change here.",
    },
  ]
  const shown = tiles.filter((t) => enabled.includes(t.feature)).map((t) => ({ ...t, key: t.title }))

  const pathsCard = enabled.includes("paths") && (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-primary/30 bg-primary/10 p-4">
      <span className={iconTile}>
        <Route className="size-[18px]" aria-hidden />
      </span>
      <div className="grid min-w-0 flex-1 basis-48 gap-0.5">
        <p className="font-medium">Not sure where to start?</p>
        <p className="text-sm text-muted-foreground">Paths are short guided programs: one small habit at a time, at your own pace.</p>
      </div>
      <Button type="button" variant="outline" onClick={onPaths} disabled={pending} className={cn(layout === "phone" && "h-11 w-full")}>
        See paths
      </Button>
    </div>
  )

  return (
    <div className="grid gap-5">
      {/* On the phone the suggestion comes first, where it's seen without scrolling. */}
      {layout === "phone" && pathsCard}
      <Tiles layout={layout} items={shown} />
      {layout === "desktop" && pathsCard}

      <div className="grid gap-1 text-sm text-muted-foreground">
        {keys && (
          <p>
            Press <Kbd>?</Kbd> any time for every keyboard shortcut.
          </p>
        )}
        {enabled.includes("reminders") && <p>Notifications stay off until you turn them on in Settings › Notifications.</p>}
      </div>
    </div>
  )
}
