"use client"

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { BellOff, BellRing, Plus, Send, Smartphone, X } from "lucide-react"
import { toast } from "sonner"
import { useLayout } from "@/components/layout/layout-context"
import { Field } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useAction } from "@/hooks/use-action"
import { BUDGET_CHOICES, deviceLabel, MAX_DIGESTS } from "@/lib/nudges"
import type { NotificationPrefs } from "@/lib/prefs"
import { cn } from "@/lib/utils"
import { addDevice, removeDevice, sendTestNotification, updateNotifications } from "../actions"
import { currentSubscription, pushSupport, subscribe, subscriptionKeys, type PushSupport } from "../push-client"

export type DeviceRow = { endpoint: string; label: string | null; createdAt: Date; lastOkAt: Date | null }

type Props = {
  prefs: NotificationPrefs
  devices: DeviceRow[]
  /** The server has VAPID keys, so it can send. */
  configured: boolean
  publicKey: string | null
  tz: string
  fading: boolean
  routinesOn: boolean
  habitsOn: boolean
  /** The "Why this works" link, rendered on the server. */
  why?: ReactNode
}

const noop = () => () => {}

export function NotificationSettings({ prefs, devices, configured, publicKey, tz, fading, routinesOn, habitsOn, why }: Props) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-6">
        <ThisDevice devices={devices} configured={configured} publicKey={publicKey} />
        <Limit prefs={prefs} />
      </div>
      <div className="grid content-start gap-6">
        <WhatYouGet prefs={prefs} fading={fading} routinesOn={routinesOn} habitsOn={habitsOn} why={why} />
        {devices.length > 0 && <Devices devices={devices} tz={tz} />}
      </div>
    </div>
  )
}

function ThisDevice({ devices, configured, publicKey }: Pick<Props, "devices" | "configured" | "publicKey">) {
  const phone = useLayout() === "phone"
  // Read in the browser only; null while rendering on the server.
  const support = useSyncExternalStore<PushSupport | null>(noop, pushSupport, () => null)
  const [mine, setMine] = useState<PushSubscription | null | undefined>(undefined)
  const [blocked, setBlocked] = useState(false)
  const { pending, run } = useAction()

  useEffect(() => {
    if (pushSupport() !== "ok") return
    currentSubscription()
      .then((sub) => {
        setMine(sub)
        setBlocked(Notification.permission === "denied")
      })
      .catch(() => setMine(null))
  }, [])

  const on = mine != null && devices.some((d) => d.endpoint === mine.endpoint)
  const size = cn(phone && "h-11")

  async function turnOn() {
    if (!publicKey) return
    let sub: PushSubscription | null = null
    try {
      sub = await subscribe(publicKey)
    } catch {
      toast.error("This browser couldn't turn notifications on.")
      return
    }
    if (!sub) {
      setBlocked(Notification.permission === "denied")
      toast("Notifications weren't allowed", { description: "Nothing changes. You can turn them on any time." })
      return
    }
    setMine(sub)
    const keys = subscriptionKeys(sub)
    await run(() => addDevice({ ...keys, label: deviceLabel(navigator.userAgent) }), "Notifications are on for this device")
  }

  async function turnOff() {
    if (!mine) return
    const { endpoint } = mine
    await mine.unsubscribe().catch(() => false)
    setMine(null)
    await run(() => removeDevice(endpoint), "Notifications are off for this device")
  }

  let message: string
  if (!configured) message = "Notifications aren't set up on the server yet. See docs/notifications.md: it needs a key pair and a schedule, once."
  else if (support === null || (support === "ok" && mine === undefined)) message = "Checking this browser…"
  else if (support === "needs-install") message = "On iPhone and iPad, notifications work once TimeTracker is on your Home Screen: tap Share, then Add to Home Screen, and open it from there."
  else if (support === "unsupported") message = "This browser can't receive notifications. Chrome, Edge, Firefox and Safari can."
  else if (blocked) message = "Notifications are blocked for this site. Allow them in the browser's site settings, then come back here."
  else if (on) message = "This device gets your nudges, even when TimeTracker is closed."
  else message = "Get your nudges here, even when TimeTracker is closed. Your browser will ask first, and you can stop any time."

  const ready = configured && support === "ok" && mine !== undefined && !blocked
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="size-4 text-muted-foreground" />
          This device
        </CardTitle>
        <CardDescription aria-live="polite">{message}</CardDescription>
      </CardHeader>
      {ready && (
        <CardContent className="flex flex-wrap gap-2">
          {on ? (
            <>
              <Button className={size} disabled={pending} onClick={() => run(() => sendTestNotification(), "Test sent")}>
                <Send />
                Send a test
              </Button>
              <Button variant="outline" className={size} disabled={pending} onClick={turnOff}>
                <BellOff />
                Stop on this device
              </Button>
            </>
          ) : (
            <Button className={size} disabled={pending || !publicKey} onClick={turnOn}>
              <BellRing />
              Send nudges to this device
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  )
}

function WhatYouGet({ prefs, fading, routinesOn, habitsOn, why }: Pick<Props, "prefs" | "fading" | "routinesOn" | "habitsOn" | "why">) {
  const digests = prefs.digests.length ? prefs.digests.join(" and ") : null
  return (
    <Card>
      <CardHeader>
        <CardTitle>What you&apos;ll get</CardTitle>
        <CardDescription>A few nudges at moments you chose, never a stream.</CardDescription>
        {why && <CardAction>{why}</CardAction>}
      </CardHeader>
      <CardContent>
        <ul className="grid gap-2.5 text-sm">
          {routinesOn && <li>Each routine, once, at its start time. It opens the routine and covers the habits inside it. Switch it off per routine.</li>}
          {habitsOn && (
            <li>
              {fading
                ? "Habits with a time, at that time while they're new. As a habit gets easier its nudge moves into a digest, and once it's nearly automatic it stops: the habit carries itself."
                : "Habits with a time, at that time."}
            </li>
          )}
          <li>{digests ? `What's still open, gathered into a digest at ${digests}.` : "No digests: you've switched them off."}</li>
          <li>At most {prefs.budget} of these a day. Past that, the app stays quiet until tomorrow.</li>
          <li>Reminders you set on notes arrive at their time and never count toward the limit.</li>
        </ul>
      </CardContent>
    </Card>
  )
}

function Limit({ prefs }: { prefs: NotificationPrefs }) {
  const phone = useLayout() === "phone"
  const [budget, setBudget] = useState(prefs.budget)
  const [digests, setDigests] = useState(prefs.digests)
  const { pending, run } = useAction()
  const control = cn(phone && "h-11")

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your limit</CardTitle>
        <CardDescription>How many nudges a day at most, and when the digests come.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            run(() => updateNotifications({ budget, digests }), "Saved")
          }}
        >
          <Field label="At most" htmlFor="nudge-budget">
            <NativeSelect id="nudge-budget" className={cn("w-full", phone && "[&>select]:h-11")} value={budget} onChange={(e) => setBudget(Number(e.target.value))}>
              {BUDGET_CHOICES.map((n) => (
                <NativeSelectOption key={n} value={n}>
                  {n} {n === 1 ? "nudge" : "nudges"} a day
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <fieldset className="grid gap-2">
            <legend className="mb-1.5 text-sm font-medium">Digests of what&apos;s still open</legend>
            {digests.map((time, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  type="time"
                  aria-label={`Digest ${i + 1}`}
                  className={cn("w-36", control)}
                  value={time}
                  onChange={(e) => setDigests(digests.map((t, j) => (j === i ? e.target.value : t)))}
                  required
                />
                <Button type="button" variant="ghost" size="icon" className={cn(phone && "size-11")} aria-label={`Remove digest ${i + 1}`} onClick={() => setDigests(digests.filter((_, j) => j !== i))}>
                  <X />
                </Button>
              </div>
            ))}
            {digests.length < MAX_DIGESTS && (
              <Button type="button" variant="outline" size="sm" className={cn("justify-self-start", control)} onClick={() => setDigests([...digests, digests.length ? "20:00" : "12:30"])}>
                <Plus />
                Add a digest
              </Button>
            )}
            <p className="text-xs text-muted-foreground">Up to {MAX_DIGESTS}. A digest only comes when something is still open.</p>
          </fieldset>
          <Button type="submit" className={cn("justify-self-start", control)} disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function Devices({ devices, tz }: { devices: DeviceRow[]; tz: string }) {
  const phone = useLayout() === "phone"
  const { pending, run } = useAction()
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: tz })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Devices</CardTitle>
        <CardDescription>Everywhere your nudges go. Each one gets the same nudge once.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-1">
          {devices.map((d) => (
            <li key={d.endpoint} className="flex items-center justify-between gap-3 rounded-lg px-1 py-1.5">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{d.label ?? "A device"}</span>
                <span className="block text-xs text-muted-foreground">
                  Added {day.format(d.createdAt)}
                  {d.lastOkAt ? ` · last reached ${day.format(d.lastOkAt)}` : ""}
                </span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                className={cn(phone && "h-11")}
                disabled={pending}
                aria-label={`Stop notifications on ${d.label ?? "this device"}`}
                onClick={() => run(() => removeDevice(d.endpoint), "Device removed")}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
