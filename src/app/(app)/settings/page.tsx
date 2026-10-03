import type { Metadata } from "next"
import { LockKeyhole } from "lucide-react"
import { PageHeader } from "@/components/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getSettings, listCategories } from "@/features/settings/queries"
import { SettingsForm } from "@/features/settings/components/settings-form"
import { CategoryManager } from "@/features/settings/components/category-manager"
import { gateConfigured } from "@/lib/gate"
import { timeZoneOptions } from "@/lib/time"
import { lock } from "@/app/unlock/actions"

export const metadata: Metadata = { title: "Settings" }

export default async function SettingsPage() {
  const [settings, categories] = await Promise.all([getSettings(), listCategories(true)])
  return (
    <>
      <PageHeader title="Settings" description="Your day, your focus rhythm and the categories you track time in." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>Timezone decides where each day starts and ends.</CardDescription>
          </CardHeader>
          <CardContent>
            <SettingsForm settings={settings} timezones={timeZoneOptions(settings.timezone)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Categories</CardTitle>
            <CardDescription>
              Weekly goals drive the Insights page. Use “at most” for things you want to limit.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryManager categories={categories} />
          </CardContent>
        </Card>
      </div>
      {gateConfigured() && (
        <form action={lock} className="mt-6">
          <Button type="submit" variant="outline">
            <LockKeyhole />
            Lock this device
          </Button>
        </form>
      )}
    </>
  )
}
