import type { ReactNode } from "react"
import { MobileBar, Sidebar } from "@/components/layout/app-nav"
import { ShellProvider } from "@/components/layout/shell"
import { getAppearanceContext, getLayout } from "@/features/settings/appearance"
import { getEnabledFeatures } from "@/features/settings/queries"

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

function DesktopShell({ children }: { children: ReactNode }) {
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
      </main>
    </div>
  )
}

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [enabled, { appearance, photo }, layout] = await Promise.all([getEnabledFeatures(), getAppearanceContext(), getLayout()])
  const Shell = layout === "phone" ? PhoneShell : DesktopShell
  return (
    <ShellProvider
      enabled={enabled}
      layout={layout}
      themeChoice={appearance.theme}
      photoCredit={photo ? { name: photo.photographer, profile: photo.profile } : null}
    >
      <SkipLink />
      <Shell>{children}</Shell>
    </ShellProvider>
  )
}
