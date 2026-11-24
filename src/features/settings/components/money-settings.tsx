"use client"

import { useState } from "react"
import { Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useAction } from "@/hooks/use-action"
import { CURRENCIES, type Currency } from "@/lib/money"
import type { MoneyPrefs } from "@/lib/prefs"
import { updateMoney } from "../actions"

/** Your hourly rate and currency, for the value of work time. Empty means none. */
export function MoneySettings({ money }: { money: MoneyPrefs }) {
  const [rate, setRate] = useState(money.hourlyRate?.toString() ?? "")
  const [currency, setCurrency] = useState<Currency>(money.currency)
  const { pending, run } = useAction()

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => updateMoney({ hourlyRate: rate.trim() ? Number(rate) : null, currency }), rate.trim() ? "Rate saved" : "Rate cleared")
      }}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-3">
        <Field label="Hourly rate" htmlFor="money-rate" hint="What an hour of your work is worth. Leave empty for none.">
          <Input id="money-rate" type="number" inputMode="decimal" min={0} step="any" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="e.g. 800" />
        </Field>
        <Field label="Currency" htmlFor="money-currency">
          <NativeSelect id="money-currency" className="w-full" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            {CURRENCIES.map((c) => (
              <NativeSelectOption key={c} value={c}>
                {c}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Button type="submit" className="justify-self-start" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  )
}
