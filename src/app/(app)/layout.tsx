import { MobileBar, Sidebar } from "@/components/layout/app-nav"
import { ShellProvider } from "@/components/layout/shell"
import { getAppearanceContext } from "@/features/settings/appearance"
import { getEnabledFeatures } from "@/features/settings/queries"

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [enabled, { appearance, photo }] = await Promise.all([getEnabledFeatures(), getAppearanceContext()])
  return (
    <ShellProvider enabled={enabled} themeChoice={appearance.theme} photoCredit={photo ? { name: photo.photographer, profile: photo.profile } : null}>
      <div className="flex min-h-dvh">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileBar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">{children}</main>
        </div>
      </div>
    </ShellProvider>
  )
}
