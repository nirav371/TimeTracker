import type { Metadata } from "next"
import { LockKeyhole } from "lucide-react"
import { PageHeader } from "@/components/shared"
import { SegmentLinks } from "@/components/segment-links"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getSettings, listCategories } from "@/features/settings/queries"
import { SettingsForm } from "@/features/settings/components/settings-form"
import { CategoryManager } from "@/features/settings/components/category-manager"
import { AppearanceSettings } from "@/features/settings/components/appearance-settings"
import { FeatureSettings } from "@/features/settings/components/feature-settings"
import { gateConfigured } from "@/lib/gate"
import { timeZoneOptions } from "@/lib/time"
import { lock } from "@/app/unlock/actions"

export const metadata: Metadata = { title: "Settings" }

const TABS = {
  general: { label: "General", description: "Your day, your focus rhythm and your timezone." },
  appearance: { label: "Appearance", description: "Themes, accent colour, shape and comfort." },
  features: { label: "Features", description: "Keep what helps, switch off what doesn't." },
  categories: { label: "Categories", description: "What you spend time on, with weekly goals." },
} as const
type Tab = keyof typeof TABS

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const params = await searchParams
  const tab: Tab = typeof params.tab === "string" && params.tab in TABS ? (params.tab as Tab) : "general"
  const settings = await getSettings()
  const { features, prefs, ...core } = settings

  return (
    <>
      <PageHeader title="Settings" description={TABS[tab].description} />
      <SegmentLinks
        className="mb-6 max-w-full overflow-x-auto"
        items={(Object.keys(TABS) as Tab[]).map((t) => ({ href: `/settings?tab=${t}`, label: TABS[t].label, active: t === tab }))}
      />

      {tab === "general" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>The timezone decides where each day starts and ends.</CardDescription>
            </CardHeader>
            <CardContent>
              <SettingsForm settings={core} timezones={timeZoneOptions(core.timezone)} />
            </CardContent>
          </Card>
          {gateConfigured() && (
            <Card className="self-start">
              <CardHeader>
                <CardTitle>This device</CardTitle>
                <CardDescription>Locking asks for the passcode again on this device.</CardDescription>
              </CardHeader>
              <CardContent>
                <form action={lock}>
                  <Button type="submit" variant="outline">
                    <LockKeyhole />
                    Lock this device
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {tab === "appearance" && <AppearanceSettings appearance={prefs.appearance} />}

      {tab === "features" && <FeatureSettings overrides={features} />}

      {tab === "categories" && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Categories</CardTitle>
            <CardDescription>Weekly goals drive Insights. Use “at most” for things you want to limit.</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryManager categories={await listCategories(true)} />
          </CardContent>
        </Card>
      )}
    </>
  )
}
