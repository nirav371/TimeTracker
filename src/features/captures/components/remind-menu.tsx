"use client"

import { useState, type ReactElement, type ReactNode } from "react"
import { Bell, BellOff, CalendarClock } from "lucide-react"
import { Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { describeReminder, reminderPresets } from "@/lib/captures"
import { addDays, formatClock, minutesOfDay, parseClock, today, zonedInstant } from "@/lib/time"

/**
 * "Remind me": quick times (in an hour, this evening, tomorrow morning, next
 * week) or a date and time of your choosing, always in your timezone.
 */
export function RemindMenu({ tz, current, onPick, trigger, children }: { tz: string; current?: Date | null; onPick: (at: Date | null) => void; trigger: ReactElement; children?: ReactNode }) {
  const [custom, setCustom] = useState(false)
  // Read the clock when the menu opens, not while rendering.
  const [now, setNow] = useState<Date | null>(null)
  const presets = now ? reminderPresets(now, tz) : []

  return (
    <>
      <DropdownMenu onOpenChange={(open) => open && setNow(new Date())}>
        <DropdownMenuTrigger render={trigger}>{children ?? <Bell />}</DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          {presets.map((p) => (
            <DropdownMenuItem key={p.id} onClick={() => onPick(p.at)}>
              <span className="flex-1">{p.label}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{now && describeReminder(p.at, now, tz)}</span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem onClick={() => setCustom(true)}>
            <CalendarClock />
            Pick a date and time…
          </DropdownMenuItem>
          {current && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onPick(null)}>
                <BellOff />
                Remove reminder
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {custom && <CustomTime tz={tz} current={current ?? null} onClose={() => setCustom(false)} onPick={onPick} />}
    </>
  )
}

function CustomTime({ tz, current, onClose, onPick }: { tz: string; current: Date | null; onClose: () => void; onPick: (at: Date) => void }) {
  const [date, setDate] = useState(() => (current ? today(tz, current) : addDays(today(tz), 1)))
  const [time, setTime] = useState(() => (current ? formatClock(minutesOfDay(current, tz)) : "09:00"))
  const [error, setError] = useState<string | null>(null)

  function save() {
    const at = zonedInstant(date, parseClock(time), tz)
    if (at.getTime() <= Date.now()) {
      setError("Pick a time in the future.")
      return
    }
    onPick(at)
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Remind me</DialogTitle>
        </DialogHeader>
        <form
          id="remind-form"
          className="grid grid-cols-2 gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <Field label="Date" htmlFor="remind-date">
            <Input id="remind-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label="Time" htmlFor="remind-time">
            <Input id="remind-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
          </Field>
          {error && (
            <p role="alert" className="col-span-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="remind-form">
            Set reminder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
