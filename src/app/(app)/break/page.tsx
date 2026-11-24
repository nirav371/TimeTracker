import type { Metadata } from "next"
import { photoForMoment, photoUrl } from "@/content/photos"
import { BreathingBreak } from "@/features/focus/components/breathing-break"
import { getEnabledFeatures, getSettings, requireFeature } from "@/features/settings/queries"
import { minutesOfDay, today as todayIn } from "@/lib/time"

export const metadata: Metadata = { title: "Restful break" }

export default async function BreakPage({ searchParams }: PageProps<"/break">) {
  await requireFeature("rest-breaks")
  const [query, settings, enabled] = await Promise.all([searchParams, getSettings(), getEnabledFeatures()])
  const tz = settings.timezone
  const photo = enabled.includes("photos") ? photoForMoment(todayIn(tz), minutesOfDay(new Date(), tz)) : null
  // Only go back somewhere inside the app.
  const backHref = typeof query.from === "string" && query.from.startsWith("/") && !query.from.startsWith("//") ? query.from : "/today"

  return (
    <BreathingBreak
      photo={photo ? { url: photoUrl(photo, 1600), alt: photo.alt, color: photo.color, credit: photo.photographer, profile: photo.profile } : null}
      backHref={backHref}
      soundOn={enabled.includes("routine-sound")}
    />
  )
}
