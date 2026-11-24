"use client"

import { useState } from "react"
import Link from "next/link"
import { Wind } from "lucide-react"
import { useHaptics, useLayout } from "@/components/layout/layout-context"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { formatTime } from "@/lib/time"
import { cn } from "@/lib/utils"
import { ENERGY_LABEL, FEELINGS, wantsABreak, type CheckIn, type Energy, type Feeling } from "@/lib/wellbeing"
import { addCheckin, setCheckinEnergy } from "../actions"

const label = (f: Feeling) => FEELINGS.find((x) => x.id === f)!.label

/**
 * A one-tap check-in, in words. Naming a feeling helps settle it, and over
 * time the check-ins show which hours lift or drain you.
 */
export function CheckinCard({ latest, tz, breaksOn }: { latest: CheckIn | null; tz: string; breaksOn: boolean }) {
  const [picked, setPicked] = useState<{ id: string | null; feeling: Feeling; energy: Energy | null } | null>(null)
  const [energyDone, setEnergyDone] = useState(false)
  const { run, pending } = useAction()
  const buzz = useHaptics()
  const phone = useLayout() === "phone"
  const chip = cn("rounded-full border px-3.5 text-sm transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60", phone ? "min-h-11" : "min-h-8")

  function feel(feeling: Feeling) {
    buzz(8)
    setPicked({ id: null, feeling, energy: null })
    setEnergyDone(false)
    let saved: string | null = null
    run(async () => {
      const result = await addCheckin(feeling)
      if (result.ok) saved = result.data as string
      return result
    }).then((ok) => {
      if (ok && saved) setPicked((p) => (p ? { ...p, id: saved } : p))
    })
  }

  function energy(level: Energy) {
    if (!picked?.id) return
    buzz(8)
    setPicked({ ...picked, energy: level })
    setEnergyDone(true)
    run(() => setCheckinEnergy(picked.id!, level))
  }

  return (
    <div className="grid gap-3">
      {!picked && (
        <p className="text-sm text-muted-foreground">
          {latest ? `Last time, at ${formatTime(latest.at, tz)}: ${label(latest.feeling).toLowerCase()}${latest.energy ? `, ${ENERGY_LABEL[latest.energy].toLowerCase()}` : ""}.` : "One word is enough."}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="How are you right now?">
        {FEELINGS.map((f) => (
          <button key={f.id} type="button" aria-pressed={picked?.feeling === f.id} disabled={pending && picked?.feeling !== f.id} onClick={() => feel(f.id)} className={cn(chip, picked?.feeling === f.id && "border-primary bg-primary/12 text-foreground")}>
            {f.label}
          </button>
        ))}
      </div>

      {picked && (
        <div className="grid gap-2" aria-live="polite">
          <p className="text-sm">Noted: {label(picked.feeling).toLowerCase()}.{!energyDone && " And your energy?"}</p>
          {!energyDone && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Energy">
              {([1, 2, 3] as const).map((level) => (
                <button key={level} type="button" disabled={!picked.id} onClick={() => energy(level)} className={chip}>
                  {ENERGY_LABEL[level]}
                </button>
              ))}
              <button type="button" onClick={() => setEnergyDone(true)} className={cn(chip, "border-transparent text-muted-foreground")}>
                Skip
              </button>
            </div>
          )}
          {breaksOn && wantsABreak(picked.feeling) && (
            <Button variant="outline" className={cn("justify-self-start", phone && "h-11")} nativeButton={false} render={<Link href="/break?from=/today" />}>
              <Wind />
              A one-minute breathing break?
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
