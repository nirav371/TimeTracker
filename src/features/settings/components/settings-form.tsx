"use client"

import { useState } from "react"
import { Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useAction } from "@/hooks/use-action"
import { WEEKDAY_SHORT } from "@/lib/time"
import type { Settings } from "@/lib/types"
import { updateSettings } from "../actions"

const HOURS = Array.from({ length: 25 }, (_, h) => h)

export function SettingsForm({ settings, timezones }: { settings: Settings; timezones: string[] }) {
  const [form, setForm] = useState(settings)
  const { pending, run } = useAction()
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setForm((f) => ({ ...f, [key]: value }))
  const num = (key: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    set(key, Number(e.target.value) as never)

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => updateSettings(form), "Settings saved")
      }}
    >
      <Field label="Timezone" htmlFor="tz">
        <NativeSelect id="tz" className="w-full" value={form.timezone} onChange={(e) => set("timezone", e.target.value)}>
          {timezones.map((tz) => (
            <NativeSelectOption key={tz} value={tz}>
              {tz}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Week starts on" htmlFor="ws">
        <NativeSelect id="ws" className="w-full" value={form.weekStart} onChange={num("weekStart")}>
          {WEEKDAY_SHORT.map((d, i) => (
            <NativeSelectOption key={d} value={i}>
              {d}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Planner starts" htmlFor="ds" hint="First hour shown">
          <NativeSelect id="ds" className="w-full" value={form.dayStartHour} onChange={num("dayStartHour")}>
            {HOURS.slice(0, 24).map((h) => (
              <NativeSelectOption key={h} value={h}>
                {String(h).padStart(2, "0")}:00
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Planner ends" htmlFor="de" hint="Last hour shown">
          <NativeSelect id="de" className="w-full" value={form.dayEndHour} onChange={num("dayEndHour")}>
            {HOURS.slice(1).map((h) => (
              <NativeSelectOption key={h} value={h}>
                {String(h).padStart(2, "0")}:00
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Focus (min)" htmlFor="fm">
          <Input id="fm" type="number" min={1} max={180} value={form.focusMinutes} onChange={num("focusMinutes")} />
        </Field>
        <Field label="Short break" htmlFor="sb">
          <Input id="sb" type="number" min={1} max={60} value={form.shortBreak} onChange={num("shortBreak")} />
        </Field>
        <Field label="Long break" htmlFor="lb">
          <Input id="lb" type="number" min={1} max={120} value={form.longBreak} onChange={num("longBreak")} />
        </Field>
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save preferences"}
        </Button>
      </div>
    </form>
  )
}
