"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Hourglass, Menu, Moon, SunMoon } from "lucide-react"
import { THEME_KEY } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { NAV } from "./nav"

function useIsActive() {
  const pathname = usePathname()
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`)
}

// The `dark` class on <html> is set before paint by THEME_SCRIPT in the root
// layout, so both icons render and CSS picks one: no hydration mismatch.
function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark")
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light")
    } catch {
      // Storage blocked: the choice lasts for this page only.
    }
  }
  return (
    <Button variant="ghost" size="icon-sm" className={className} aria-label="Toggle dark mode" onClick={toggle}>
      <Moon className="dark:hidden" />
      <SunMoon className="hidden dark:block" />
    </Button>
  )
}

export function Sidebar() {
  const isActive = useIsActive()
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r bg-sidebar px-3 py-4 md:flex">
      <div className="mb-6 flex items-center justify-between px-2">
        <Link href="/today" className="flex items-center gap-2 font-heading font-semibold">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Hourglass className="size-4" />
          </span>
          TimeTracker
        </Link>
        <ThemeToggle />
      </div>
      <nav className="flex flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground",
              isActive(href) && "bg-sidebar-accent font-medium text-sidebar-foreground",
            )}
          >
            <Icon className={cn("size-4", isActive(href) && "text-primary")} />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  )
}

export function MobileBar() {
  const isActive = useIsActive()
  const primary = NAV.filter((n) => n.mobile)
  const more = NAV.filter((n) => !n.mobile)
  const moreActive = more.some((n) => isActive(n.href))
  return (
    <>
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b bg-background/90 px-4 backdrop-blur md:hidden">
        <Link href="/today" className="flex items-center gap-2 font-heading font-semibold">
          <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Hourglass className="size-3.5" />
          </span>
          TimeTracker
        </Link>
        <ThemeToggle />
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {primary.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground",
              isActive(href) && "text-primary",
            )}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              "flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground outline-none",
              moreActive && "text-primary",
            )}
          >
            <Menu className="size-5" />
            More
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" className="min-w-44">
            {more.map(({ href, label, icon: Icon }) => (
              <DropdownMenuItem key={href} nativeButton={false} render={<Link href={href} />}>
                <Icon />
                {label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
    </>
  )
}
