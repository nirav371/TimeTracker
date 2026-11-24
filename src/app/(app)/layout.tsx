import type { ReactNode } from "react"
import { MobileBar, Sidebar } from "@/components/layout/app-nav"
import { NowRail } from "@/components/layout/now-rail"
import { ShellProvider } from "@/components/layout/shell"
import { getAppearanceContext, getLayout } from "@/features/settings/appearance"
import { getEnabledFeatures, getSettings } from "@/features/settings/queries"
import { loadRail, type RailData } from "@/features/today/rail"
import { inboxSummary, listOpenReminders } from "@/features/captures/queries"
import { getRunningEntry } from "@/features/timelog/queries"
import { PhoneTimerBar } from "@/features/timelog/components/running-timer"

// Two designs, one brain: the server picks the phone or desktop shell for this
// device (see src/lib/layout.ts). Pages pick their own views the same way.

function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg"
    >
      Skip to content
    </a>
  )
}

function DesktopShell({ children, rail }: { children: ReactNode; rail: RailData }) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Only when the desktop window is narrow. */}
        <MobileBar fallback />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 outline-none md:px-8 md:pt-8 md:pb-12">
          {children}
        </main>
      </div>
      <NowRail data={rail} />
    </div>
  )
}

function PhoneShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <MobileBar />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-lg flex-1 px-4 pt-4 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none"
      >
        {children}
        <PhoneTimerBar />
      </main>
    </div>
  )
}

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [enabled, { appearance, photo }, layout, settings] = await Promise.all([getEnabledFeatures(), getAppearanceContext(), getLayout(), getSettings()])
  // The Now rail is desktop only, so the phone never pays for its data.
  const rail = layout === "desktop" ? await loadRail() : null
  // Reminders due within a day go to the watcher; the inbox count goes to the nav badge.
  const [reminders, inbox, running] = await Promise.all([
    enabled.includes("reminders") ? listOpenReminders(24) : Promise.resolve([]),
    enabled.includes("capture") ? inboxSummary() : Promise.resolve({ count: 0, oldest: null }),
    // A running timer shows on every page, so it is never forgotten.
    enabled.includes("timelog") ? getRunningEntry() : Promise.resolve(null),
  ])
  return (
    <ShellProvider
      enabled={enabled}
      layout={layout}
      shortcuts={appearance.shortcuts}
      haptics={appearance.haptics}
      tz={settings.timezone}
      reminders={reminders}
      inboxCount={inbox.count}
      themeChoice={appearance.theme}
      photoCredit={photo ? { name: photo.photographer, profile: photo.profile } : null}
      running={running}
    >
      <SkipLink />
      {rail ? <DesktopShell rail={rail}>{children}</DesktopShell> : <PhoneShell>{children}</PhoneShell>}
    </ShellProvider>
  )
}
