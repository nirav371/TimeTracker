"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { useAction } from "@/hooks/use-action"
import { cn } from "@/lib/utils"
import { updateDashboard } from "@/features/settings/actions"
import type { Layout } from "@/lib/layout"
import type { WidgetSize } from "@/lib/prefs"

export type CustomizerSlot = { id: string; label: string; description: string; hidden: boolean; available: boolean; featureLabel: string }

/** Show, hide and reorder the Today widgets. Opens from the header, or with ?customize=1 (the palette uses that). */
type Props = { device: Layout; sizes: Record<string, WidgetSize>; slots: CustomizerSlot[]; defaults: string[]; openFromUrl?: boolean }

export function DashboardCustomizer({ device, sizes, slots, defaults, openFromUrl = false }: Props) {
  const router = useRouter()
  const [fromUrl, setFromUrl] = useState(openFromUrl)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(slots)
  const { pending, run } = useAction()
  const isOpen = open || fromUrl

  function changeOpen(next: boolean) {
    if (next) setItems(slots)
    setOpen(next)
    if (!next && fromUrl) {
      setFromUrl(false)
      router.replace("/today", { scroll: false })
    }
  }

  function move(index: number, by: -1 | 1) {
    setItems((list) => {
      const target = index + by
      if (target < 0 || target >= list.length) return list
      const copy = [...list]
      ;[copy[index], copy[target]] = [copy[target], copy[index]]
      return copy
    })
  }

  function reset() {
    const byId = new Map(items.map((s) => [s.id, s]))
    setItems(defaults.map((id) => ({ ...byId.get(id)!, hidden: false })))
  }

  async function save() {
    const ok = await run(() => updateDashboard({ device, sizes, order: items.map((s) => s.id), hidden: items.filter((s) => s.hidden).map((s) => s.id) }), "Dashboard saved")
    if (ok) changeOpen(false)
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => changeOpen(true)}>
        <SlidersHorizontal />
        Customize
      </Button>
      <Dialog open={isOpen} onOpenChange={changeOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Customize Today</DialogTitle>
            <DialogDescription>Choose what your dashboard shows and in what order. Hidden widgets keep their data.</DialogDescription>
          </DialogHeader>
          <ol className="-mx-1 grid max-h-[60vh] gap-1 overflow-y-auto px-1">
            {items.map((s, i) => (
              <li key={s.id} className={cn("flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-2.5", (!s.available || s.hidden) && "opacity-70")}>
                <div className="flex flex-col">
                  <Button variant="ghost" size="icon-xs" aria-label={`Move ${s.label} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                    <ChevronUp />
                  </Button>
                  <Button variant="ghost" size="icon-xs" aria-label={`Move ${s.label} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                    <ChevronDown />
                  </Button>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.available ? (
                      s.description
                    ) : (
                      <>
                        Turn on {s.featureLabel} to use it.{" "}
                        <Link href="/settings?tab=features" className="underline underline-offset-2 hover:text-foreground">
                          Features
                        </Link>
                      </>
                    )}
                  </p>
                </div>
                <Switch
                  checked={s.available && !s.hidden}
                  disabled={!s.available}
                  aria-label={`Show ${s.label}`}
                  onCheckedChange={(on) => setItems((list) => list.map((x) => (x.id === s.id ? { ...x, hidden: !on } : x)))}
                />
              </li>
            ))}
          </ol>
          <DialogFooter className="sm:justify-between">
            <Button variant="ghost" onClick={reset} disabled={pending}>
              Reset to default
            </Button>
            <Button onClick={save} disabled={pending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
