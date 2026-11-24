"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Check, Inbox, Keyboard, LayoutGrid, ListPlus, Palette, Quote, Settings2, SlidersHorizontal, Timer, ToggleRight } from "lucide-react"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import { useAction } from "@/hooks/use-action"
import { applyAppearance } from "@/lib/appearance-client"
import type { Layout } from "@/lib/layout"
import { THEMES, type ThemeChoice } from "@/lib/themes"
import { createTask } from "@/features/tasks/actions"
import { createCapture } from "@/features/captures/actions"
import { ReminderWatcher } from "@/features/captures/components/reminder-watcher"
import { CelebrationLayer } from "@/components/celebration"
import { PushBridge } from "@/features/notifications/components/push-bridge"
import type { Capture } from "@/lib/captures"
import type { TimeEntry } from "@/lib/types"
import { updateAppearance } from "@/features/settings/actions"
import { HapticsContext, LayoutContext } from "./layout-context"
import { CaptureSheet } from "./capture-sheet"
import { ShortcutsDialog, useShortcuts } from "./shortcuts"
import { visibleNav } from "./nav"

export type PhotoCredit = { name: string; profile: string } | null

type ShellState = {
  enabled: readonly string[]
  /** Items waiting in the capture inbox (for the nav badge). */
  inboxCount: number
  /** Which design this page is rendered in. */
  layout: Layout
  themeChoice: ThemeChoice
  photoCredit: PhotoCredit
  /** The time-log timer, while one runs. */
  running: TimeEntry | null
  openPalette: (mode?: "search" | "capture") => void
  setTheme: (choice: ThemeChoice) => void
}

const ShellContext = createContext<ShellState | null>(null)

export function useShell(): ShellState {
  const ctx = useContext(ShellContext)
  if (!ctx) throw new Error("useShell must be used inside <ShellProvider>")
  return ctx
}

export function ShellProvider({
  enabled,
  layout,
  shortcuts,
  haptics,
  tz,
  reminders,
  inboxCount,
  themeChoice: initialTheme,
  photoCredit,
  running,
  children,
}: {
  enabled: readonly string[]
  layout: Layout
  /** Single-key shortcuts (desktop design, unless switched off). */
  shortcuts: boolean
  /** Light vibrations (phone), unless switched off. */
  haptics: boolean
  /** Your timezone, so "today" and "tomorrow" mean your day. */
  tz: string
  /** Reminders due in the next day, for the watcher. */
  reminders: Capture[]
  inboxCount: number
  themeChoice: ThemeChoice
  photoCredit: PhotoCredit
  running: TimeEntry | null
  children: ReactNode
}) {
  const [palette, setPalette] = useState<{ open: boolean; mode: "search" | "capture" }>({ open: false, mode: "search" })
  const [themeChoice, setThemeChoice] = useState(initialTheme)
  const { run } = useAction()

  const [capture, setCapture] = useState(false)
  // On the phone, capture is a bottom sheet in thumb reach; on desktop it is the palette.
  const openPalette = useCallback(
    (mode: "search" | "capture" = "search") => (mode === "capture" && layout === "phone" ? setCapture(true) : setPalette({ open: true, mode })),
    [layout],
  )
  const [help, setHelp] = useState(false)
  const openHelp = useCallback(() => setHelp(true), [])
  useShortcuts({ active: layout === "desktop" && shortcuts, enabled, openPalette, openHelp })

  const setTheme = useCallback(
    (choice: ThemeChoice) => {
      setThemeChoice(choice)
      applyAppearance({ theme: choice })
      run(() => updateAppearance({ theme: choice }))
    },
    [run],
  )

  // Ctrl/⌘ + K opens the palette from anywhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setPalette((p) => ({ open: !p.open, mode: "search" }))
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const value = useMemo(
    () => ({ enabled, inboxCount, layout, themeChoice, photoCredit, running, openPalette, setTheme }),
    [enabled, inboxCount, layout, themeChoice, photoCredit, running, openPalette, setTheme],
  )

  return (
    <ShellContext.Provider value={value}>
      <LayoutContext.Provider value={layout}>
      <HapticsContext.Provider value={haptics}>
      {children}
      <CommandPalette
        open={palette.open}
        mode={palette.mode}
        onOpenChange={(open) => setPalette((p) => ({ ...p, open }))}
        enabled={enabled}
        themeChoice={themeChoice}
        onTheme={setTheme}
        onHelp={layout === "desktop" ? openHelp : undefined}
      />
      <ShortcutsDialog open={help} onOpenChange={setHelp} />
      {layout === "phone" && <CaptureSheet open={capture} onOpenChange={setCapture} tz={tz} toInbox={enabled.includes("capture")} />}
      {enabled.includes("reminders") && <ReminderWatcher reminders={reminders} tz={tz} />}
      <CelebrationLayer enabled={enabled.includes("celebrations")} />
      <PushBridge />
      </HapticsContext.Provider>
      </LayoutContext.Provider>
    </ShellContext.Provider>
  )
}

function CommandPalette({
  open,
  mode,
  onOpenChange,
  enabled,
  themeChoice,
  onTheme,
  onHelp,
}: {
  open: boolean
  mode: "search" | "capture"
  onOpenChange: (open: boolean) => void
  enabled: readonly string[]
  themeChoice: ThemeChoice
  onTheme: (choice: ThemeChoice) => void
  onHelp?: () => void
}) {
  const router = useRouter()
  const { run } = useAction()
  const [query, setQuery] = useState("")
  const nav = visibleNav(enabled)
  const has = (key: string) => enabled.includes(key)
  const text = query.trim()

  function close() {
    onOpenChange(false)
    setQuery("")
  }

  function go(href: string) {
    close()
    router.push(href)
  }

  const toInbox = enabled.includes("capture")

  async function addTask() {
    if (!text) return
    const title = text
    close()
    const ok = await run(() => createTask({ title }))
    if (ok) toast.success("Added to Tasks", { description: title, action: { label: "Open", onClick: () => router.push("/tasks?view=inbox") } })
  }

  async function addToInbox() {
    if (!text) return
    const body = text
    close()
    const ok = await run(() => createCapture(body, "inbox"))
    if (ok) toast.success("Added to your inbox", { description: body, action: { label: "Open", onClick: () => router.push("/inbox") } })
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(true) : close())}
      title="Command palette"
      description="Go anywhere, change the theme, or jot down a task."
      className="sm:max-w-lg"
    >
      <Command className="bg-transparent">
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder={mode === "capture" ? "Jot down a task, then press Enter…" : "Search, go to, or type a task to add…"}
      />
      <CommandList>
        <CommandEmpty>Type to search, or write a task to capture it.</CommandEmpty>

        {mode === "search" && (
          <>
            <CommandGroup heading="Go to">
              {nav.map(({ href, label, icon: Icon }) => (
                <CommandItem key={href} value={`go ${label}`} onSelect={() => go(href)}>
                  <Icon />
                  {label}
                </CommandItem>
              ))}
              <CommandItem value="go settings preferences" onSelect={() => go("/settings")}>
                <Settings2 />
                Settings
              </CommandItem>
            </CommandGroup>

            <CommandGroup heading="Do">
              {has("focus") && (
                <CommandItem value="start focus session pomodoro" onSelect={() => go("/focus")}>
                  <Timer />
                  Start a focus session
                </CommandItem>
              )}
              {has("dashboard") && (
                <CommandItem value="customize dashboard widgets today layout" onSelect={() => go("/today?customize=1")}>
                  <LayoutGrid />
                  Customize dashboard
                </CommandItem>
              )}
              {(has("quotes") || has("photos")) && (
                <CommandItem value="quotes my own add quote photos collections" onSelect={() => go("/settings?tab=quotes")}>
                  <Quote />
                  Quotes & photos
                </CommandItem>
              )}
              <CommandItem value="features switch on off customise" onSelect={() => go("/settings?tab=features")}>
                <ToggleRight />
                Choose features
              </CommandItem>
              {onHelp && (
                <CommandItem
                  value="keyboard shortcuts keys help"
                  onSelect={() => {
                    onOpenChange(false)
                    onHelp()
                  }}
                >
                  <Keyboard />
                  Keyboard shortcuts
                  <CommandShortcut>?</CommandShortcut>
                </CommandItem>
              )}
              <CommandItem value="appearance accent radius text size" onSelect={() => go("/settings?tab=appearance")}>
                <SlidersHorizontal />
                Appearance settings
              </CommandItem>
            </CommandGroup>

            <CommandGroup heading="Theme">
              {(["system", ...THEMES.map((t) => t.id)] as ThemeChoice[]).map((id) => {
                const theme = THEMES.find((t) => t.id === id)
                return (
                  <CommandItem key={id} value={`theme ${id} ${theme?.description ?? "follow device"}`} onSelect={() => onTheme(id)}>
                    <Palette />
                    {theme ? `${theme.label} theme` : "Match my device"}
                    {themeChoice === id && <Check className="ml-auto" />}
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </>
        )}
        {/* Capture sits last and its search values never contain the typed text, so a
            matching command wins Enter; with no match, Enter captures the text (to the
            inbox when it is on, otherwise as a task). */}
        {text && (
          <CommandGroup heading="Capture" forceMount>
            {toInbox && (
              <CommandItem forceMount value="capture-to-inbox" onSelect={addToInbox}>
                <Inbox />
                <span className="truncate">
                  Add to inbox <span className="font-medium">“{text}”</span>
                </span>
                <CommandShortcut>↵</CommandShortcut>
              </CommandItem>
            )}
            <CommandItem forceMount value="capture-new-task" onSelect={addTask}>
              <ListPlus />
              <span className="truncate">
                Add as a task <span className="font-medium">“{text}”</span>
              </span>
              {!toInbox && <CommandShortcut>↵</CommandShortcut>}
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
      </Command>
    </CommandDialog>
  )
}
