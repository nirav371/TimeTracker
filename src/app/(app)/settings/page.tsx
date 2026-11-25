import type { Metadata } from "next"
import Link from "next/link"
import { LockKeyhole, Sparkles } from "lucide-react"
import { PageHeader } from "@/components/shared"
import { SegmentLinks } from "@/components/segment-links"
import { Button } from "@/components/ui/button"
import Image from "next/image"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getEnabledFeatures, getSettings, listCategories } from "@/features/settings/queries"
import { SettingsForm } from "@/features/settings/components/settings-form"
import { CategoryManager } from "@/features/settings/components/category-manager"
import { AppearanceSettings } from "@/features/settings/components/appearance-settings"
import { FeatureSettings } from "@/features/settings/components/feature-settings"
import { MoneySettings } from "@/features/settings/components/money-settings"
import { NotificationSettings } from "@/features/notifications/components/notification-settings"
import { listDevices } from "@/features/notifications/queries"
import type { FeatureKey } from "@/content/features"
import type { NotificationPrefs } from "@/lib/prefs"
import { pushConfigured } from "@/lib/push"
import { WhyThisWorks } from "@/components/science/why-this-works"
import { PHOTO_BUCKETS, photoForMoment, photoUrl, type PhotoBucket } from "@/content/photos"
import { QUOTES } from "@/content/quotes"
import { QuoteLibrary } from "@/features/quotes/components/quote-library"
import { QuoteSettings } from "@/features/quotes/components/quote-settings"
import { listMyQuotes } from "@/features/quotes/queries"
import { gateConfigured } from "@/lib/gate"
import { QUOTE_SOURCES, type QuoteSource } from "@/lib/quotes"
import { timeZoneOptions, today as todayIn } from "@/lib/time"
import { lock } from "@/app/unlock/actions"

export const metadata: Metadata = { title: "Settings" }

const TABS = {
  general: { label: "General", description: "Your day, your focus rhythm and your timezone." },
  appearance: { label: "Appearance", description: "Themes, accent colour, shape and comfort." },
  features: { label: "Features", description: "Keep what helps, switch off what doesn't." },
  notifications: { label: "Notifications", description: "A few nudges on your phone and computer, within a limit you set." },
  categories: { label: "Categories", description: "What you spend time on, with weekly goals." },
  quotes: { label: "Quotes & photos", description: "Daily quotes, your own lines, and the nature photos." },
} as const
type Tab = keyof typeof TABS

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const params = await searchParams
  const tab: Tab = typeof params.tab === "string" && params.tab in TABS ? (params.tab as Tab) : "general"
  const [settings, enabled] = await Promise.all([getSettings(), getEnabledFeatures()])
  const { features, prefs, ...core } = settings
  const valueOfTime = enabled.includes("hourly-rate")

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
          {valueOfTime && (
            <Card id="money" className="scroll-mt-24 self-start">
              <CardHeader>
                <CardTitle>Value of time</CardTitle>
                <CardDescription>Shows what your work time is worth. Only categories marked as work are counted; rest and family are never priced.</CardDescription>
              </CardHeader>
              <CardContent>
                <MoneySettings money={prefs.money} />
              </CardContent>
            </Card>
          )}
          <Card className="self-start">
            <CardHeader>
              <CardTitle>Getting started</CardTitle>
              <CardDescription>The short welcome from your first visit: your day, a theme, how much to switch on and a first note.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" nativeButton={false} render={<Link href="/welcome" />}>
                <Sparkles />
                Replay the welcome
              </Button>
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

      {tab === "notifications" && <NotificationsTab prefs={prefs.notifications} enabled={enabled} timezone={core.timezone} />}

      {tab === "quotes" && <QuotesTab timezone={core.timezone} collections={prefs.quotes.collections} />}

      {tab === "categories" && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Categories</CardTitle>
            <CardDescription>Weekly goals drive Insights. Use “at most” for things you want to limit.</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryManager categories={await listCategories(true)} showKind={valueOfTime} />
          </CardContent>
        </Card>
      )}
    </>
  )
}

async function NotificationsTab({ prefs, enabled, timezone }: { prefs: NotificationPrefs; enabled: FeatureKey[]; timezone: string }) {
  if (!enabled.includes("reminders")) {
    return (
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Reminders are off</CardTitle>
          <CardDescription>Turn on Reminders in Settings › Features to get nudges on your devices.</CardDescription>
        </CardHeader>
      </Card>
    )
  }
  const devices = await listDevices()
  return (
    <NotificationSettings
      prefs={prefs}
      devices={devices.map(({ endpoint, label, createdAt, lastOkAt }) => ({ endpoint, label, createdAt, lastOkAt }))}
      configured={pushConfigured()}
      publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null}
      tz={timezone}
      fading={enabled.includes("fading-reminders")}
      routinesOn={enabled.includes("routines")}
      habitsOn={enabled.includes("habits")}
      why={<WhyThisWorks ids={["fitz-2019-batching", "kushlev-dunn-2015-email", "stawarz-2015-habit-apps", "renfree-2016-dependency"]} />}
    />
  )
}

const BUCKET_LABEL: Record<PhotoBucket, { label: string; hours: string; minute: number }> = {
  dawn: { label: "Dawn", hours: "5–9", minute: 6 * 60 },
  day: { label: "Day", hours: "9–17", minute: 12 * 60 },
  dusk: { label: "Dusk", hours: "17–20", minute: 18 * 60 },
  night: { label: "Night", hours: "20–5", minute: 22 * 60 },
}

async function QuotesTab({ timezone, collections }: { timezone: string; collections: QuoteSource[] }) {
  const enabled = await getEnabledFeatures()
  const quotesOn = enabled.includes("quotes")
  const date = todayIn(timezone)
  const mine = quotesOn ? await listMyQuotes() : []
  const counts = Object.fromEntries(
    QUOTE_SOURCES.map((s) => [s, s === "mine" ? mine.length : QUOTES.filter((q) => q.collection === s).length]),
  ) as Record<QuoteSource, number>

  return (
    <div className="grid gap-6">
      {quotesOn ? (
        <QuoteSettings collections={collections} counts={counts} quotes={mine} />
      ) : (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Quotes are off</CardTitle>
            <CardDescription>Turn on Quotes in Settings › Features to see a daily quote and add your own.</CardDescription>
          </CardHeader>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Nature photos</CardTitle>
          <CardDescription>
            {enabled.includes("photos")
              ? "Today's photo follows the time of day and changes daily. 20 free-licence Unsplash photos, always shown with the photographer's name."
              : "Nature photos are off. Turn them on in Settings › Features."}
          </CardDescription>
          <CardAction>
            <WhyThisWorks ids={["berman-2008-nature-cognition", "lee-2015-green-micro-break"]} />
          </CardAction>
        </CardHeader>
        <CardContent>
          <ul aria-label="Today's photos" className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {PHOTO_BUCKETS.map((bucket) => {
              const photo = photoForMoment(date, BUCKET_LABEL[bucket].minute)
              return (
                <li key={bucket} className="grid gap-1.5">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-lg ring-1 ring-foreground/10" style={{ backgroundColor: photo.color }}>
                    <Image src={photoUrl(photo, 480)} alt={photo.alt} fill unoptimized sizes="240px" className="object-cover" />
                  </div>
                  <p className="text-xs">
                    <span className="font-medium">{BUCKET_LABEL[bucket].label}</span>{" "}
                    <span className="text-muted-foreground">{BUCKET_LABEL[bucket].hours}</span>
                  </p>
                  <a href={`${photo.profile}?utm_source=timetracker&utm_medium=referral`} target="_blank" rel="noreferrer" className="truncate text-xs text-muted-foreground hover:text-foreground">
                    {photo.photographer} / Unsplash
                  </a>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>

      {quotesOn && <QuoteLibrary />}
    </div>
  )
}
