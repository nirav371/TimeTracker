"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Check, Hourglass, Palette, Plus, Search, Settings2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { THEMES, type ThemeChoice } from "@/lib/themes"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { navGroups, visibleNav, type NavItem } from "./nav"
import { useShell } from "./shell"
import { SidebarTimer } from "@/features/timelog/components/running-timer"

function useIsActive() {
  const pathname = usePathname()
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`)
}

const THEME_OPTIONS: { id: ThemeChoice; label: string }[] = [
  { id: "system", label: "Match my device" },
  ...THEMES.map((t) => ({ id: t.id as ThemeChoice, label: t.label })),
]

/** The theme picker: an icon button that names the current theme. */
function ThemeMenu({ className }: { className?: string }) {
  const { themeChoice, setTheme } = useShell()
  const current = THEME_OPTIONS.find((o) => o.id === themeChoice)?.label ?? "Theme"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Theme: ${current}`}
        title={`Theme: ${current}`}
        className={cn(
          "flex size-9 items-center justify-center rounded-lg text-sidebar-foreground/80 outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        <Palette className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="end" className="min-w-52">
        {THEME_OPTIONS.map((o) => (
          <DropdownMenuItem key={o.id} onClick={() => setTheme(o.id)}>
            <span className="flex-1">{o.label}</span>
            {themeChoice === o.id && <Check />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem nativeButton={false} render={<Link href="/settings?tab=appearance" />}>
          Appearance settings…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Logo() {
  return (
    <Link href="/today" className="flex items-center gap-2.5 font-heading text-[15px] font-semibold tracking-tight">
      <span className="flex size-8 items-center justify-center rounded-[10px] bg-primary text-primary-foreground shadow-[0_4px_16px_-4px] shadow-primary/60">
        <Hourglass className="size-4" />
      </span>
      TimeTracker
    </Link>
  )
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon
  const { inboxCount } = useShell()
  const badge = item.href === "/inbox" && inboxCount > 0 ? inboxCount : null
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground [@media(max-height:760px)]:py-1.5",
        active && "bg-sidebar-accent font-medium text-sidebar-foreground",
      )}
    >
      {active && <span aria-hidden className="absolute top-1/2 -left-3 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary" />}
      <Icon className={cn("size-[18px] transition-colors", active ? "text-primary" : "text-sidebar-foreground/55 group-hover:text-sidebar-foreground/80")} />
      <span className="flex-1">{item.label}</span>
      {badge !== null && (
        <span className="rounded-full bg-primary/15 px-1.5 text-[11px] font-medium text-primary tabular-nums" aria-label={`${badge} waiting`}>
          {badge}
        </span>
      )}
    </Link>
  )
}

/**
 * Which ends of a scroll area have more content past them, so they can fade
 * out instead of showing a scrollbar. ResizeObserver reports once on start.
 */
function useScrollEdges<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [edges, setEdges] = useState({ top: false, bottom: false })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const top = el.scrollTop > 1
      const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1
      setEdges((e) => (e.top === top && e.bottom === bottom ? e : { top, bottom }))
    }
    const ro = new ResizeObserver(update)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    el.addEventListener("scroll", update, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener("scroll", update)
    }
  }, [])
  return [ref, edges] as const
}

function fadeMask({ top, bottom }: { top: boolean; bottom: boolean }) {
  if (!top && !bottom) return undefined
  const mask = `linear-gradient(to bottom, ${top ? "transparent, #000 1.5rem" : "#000"}, ${bottom ? "#000 calc(100% - 1.5rem), transparent" : "#000"})`
  return { maskImage: mask, WebkitMaskImage: mask }
}

/**
 * The desktop sidebar. It is built to fit without a scrollbar: theme and
 * settings sit beside the logo (where the phone has them), Capture anchors the
 * bottom, and only the page list can scroll, on very short windows, with a fade
 * instead of a bar.
 */
export function Sidebar() {
  const isActive = useIsActive()
  const { enabled, openPalette, photoCredit } = useShell()
  const [scrollRef, edges] = useScrollEdges<HTMLDivElement>()
  const items = visibleNav(enabled)
  const top = items.filter((i) => i.group === null)
  const footer = items.filter((i) => i.group === "footer")
  const settingsActive = isActive("/settings")

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 p-3 md:block">
      <div className="glass-surface flex h-full flex-col gap-4 rounded-2xl border border-sidebar-border bg-sidebar px-3 py-4 [@media(max-height:760px)]:gap-3 [@media(max-height:760px)]:py-3">
        <div className="flex items-center justify-between gap-1 pl-1.5">
          <Logo />
          <div className="flex items-center gap-0.5">
            <ThemeMenu className="size-8" />
            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              aria-current={settingsActive ? "page" : undefined}
              className={cn(
                "flex size-8 items-center justify-center rounded-lg text-sidebar-foreground/80 outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring",
                settingsActive && "bg-sidebar-accent text-primary",
              )}
            >
              <Settings2 className="size-4" />
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openPalette("search")}
          className="flex items-center gap-2.5 rounded-lg border border-sidebar-border bg-background/40 px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <Search className="size-4" />
          <span className="flex-1 text-left">Search or add</span>
          <kbd className="rounded border border-sidebar-border px-1.5 font-sans text-[11px]">Ctrl K</kbd>
        </button>

        {/* Only this part scrolls, and only if it must. -mx-3/px-3 keep the
            active marker (which sits in the card's padding) from being clipped. */}
        <div ref={scrollRef} className="-mx-3 -my-1 min-h-0 flex-1 overflow-y-auto px-3 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={fadeMask(edges)}>
          <nav aria-label="Main" className="flex flex-col gap-4 [@media(max-height:760px)]:gap-3">
            <div className="flex flex-col gap-0.5">
              {top.map((item) => (
                <NavLink key={item.href} item={item} active={isActive(item.href)} />
              ))}
            </div>
            {navGroups(items).map(({ group, items: groupItems }) => (
              <div key={group} className="flex flex-col gap-0.5">
                <p className="mb-1 px-2.5 text-[11px] font-medium tracking-wider text-sidebar-foreground/50 uppercase">{group}</p>
                {groupItems.map((item) => (
                  <NavLink key={item.href} item={item} active={isActive(item.href)} />
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-2">
          <SidebarTimer />
          <button
            type="button"
            onClick={() => openPalette("capture")}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground shadow-[0_8px_24px_-8px] shadow-primary/70 transition-transform active:scale-[0.98]"
          >
            <Plus className="size-4" />
            Capture
          </button>
          {(footer.length > 0 || photoCredit) && (
            <div className="flex min-h-6 items-center justify-between gap-2 px-1 text-[11px] text-sidebar-foreground/65">
              {footer.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive(href) ? "page" : undefined}
                  className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground", isActive(href) && "text-primary")}
                >
                  <Icon className="size-3.5" />
                  {label}
                </Link>
              ))}
              {photoCredit && (
                <a
                  href={`${photoCredit.profile}?utm_source=timetracker&utm_medium=referral`}
                  target="_blank"
                  rel="noreferrer"
                  title={`Photo by ${photoCredit.name} on Unsplash`}
                  aria-label={`Photo by ${photoCredit.name} on Unsplash (opens in a new tab)`}
                  className="ml-auto min-w-0 truncate rounded-md px-1.5 py-1 hover:text-sidebar-foreground"
                >
                  {photoCredit.name} · Unsplash
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}

/**
 * The phone navigation: a top bar and a thumb-reach tab bar with the capture
 * button in the middle. `fallback` hides it on wide screens (the desktop
 * design uses it only when its window is narrow).
 */
export function MobileBar({ fallback = false }: { fallback?: boolean }) {
  const isActive = useIsActive()
  const { enabled, openPalette, inboxCount } = useShell()
  const items = visibleNav(enabled)
  const today = items.find((i) => i.href === "/today")
  const footer = items.filter((i) => i.group === "footer")
  const groups = navGroups(items).map((g, i, all) => (i === all.length - 1 ? { ...g, items: [...g.items, ...footer] } : g))
  const left = groups.slice(0, 1)
  const right = groups.slice(1)

  const tab = "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] text-muted-foreground transition-colors"

  function GroupTab({ group, items: groupItems }: { group: string; items: NavItem[] }) {
    const active = groupItems.some((i) => isActive(i.href))
    const Icon = groupItems[0].icon
    if (groupItems.length === 1) {
      return (
        <Link href={groupItems[0].href} aria-current={active ? "page" : undefined} className={cn(tab, active && "text-primary")}>
          <Icon className="size-5" />
          {groupItems[0].label}
        </Link>
      )
    }
    return (
      <DropdownMenu>
        <DropdownMenuTrigger className={cn(tab, "outline-none", active && "text-primary")}>
          <Icon className="size-5" />
          {group}
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="center" sideOffset={12} className="min-w-44">
          {groupItems.map(({ href, label, icon: ItemIcon }) => (
            <DropdownMenuItem key={href} nativeButton={false} render={<Link href={href} />}>
              <ItemIcon />
              <span className="flex-1">{label}</span>
              {href === "/inbox" && inboxCount > 0 && <span className="text-xs text-muted-foreground tabular-nums">{inboxCount}</span>}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <>
      <header className={cn("glass-surface sticky top-0 z-30 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center justify-between border-b border-sidebar-border bg-sidebar px-4 pt-[env(safe-area-inset-top)]", fallback && "md:hidden")}>
        <Logo />
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Search" onClick={() => openPalette("search")} className="flex size-9 items-center justify-center rounded-lg text-sidebar-foreground/80 hover:bg-sidebar-accent">
            <Search className="size-4" />
          </button>
          <ThemeMenu />
          <Link href="/settings" aria-label="Settings" className="flex size-9 items-center justify-center rounded-lg text-sidebar-foreground/80 hover:bg-sidebar-accent">
            <Settings2 className="size-4" />
          </Link>
        </div>
      </header>

      <nav
        aria-label="Main"
        className={cn("glass-surface fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-lg grid-flow-col auto-cols-fr items-center gap-1 rounded-2xl border border-sidebar-border bg-sidebar p-1.5", fallback && "md:hidden")}
      >
        {today && (
          <Link href={today.href} aria-current={isActive(today.href) ? "page" : undefined} className={cn(tab, isActive(today.href) && "text-primary")}>
            <today.icon className="size-5" />
            Today
          </Link>
        )}
        {left.map((g) => (
          <GroupTab key={g.group} {...g} />
        ))}
        <button
          type="button"
          aria-label="Capture a task"
          onClick={() => openPalette("capture")}
          className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_8px_24px_-6px] shadow-primary/70 transition-transform active:scale-95"
        >
          <Plus className="size-5" strokeWidth={2.5} />
        </button>
        {right.map((g) => (
          <GroupTab key={g.group} {...g} />
        ))}
      </nav>
    </>
  )
}
