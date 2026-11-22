import "server-only"
import { cache } from "react"
import { headers } from "next/headers"
import { userAgent } from "next/server"
import { photoForMoment, type Photo } from "@/content/photos"
import { resolveLayout, type Layout } from "@/lib/layout"
import { DEFAULT_APPEARANCE, type Appearance } from "@/lib/prefs"
import { serverTheme, type ThemeDef } from "@/lib/themes"
import { minutesOfDay, today } from "@/lib/time"
import { getSettings } from "./queries"

export type AppearanceContext = { appearance: Appearance; theme: ThemeDef; photo: Photo | null }

/**
 * Appearance for the root layout. Never throws: the unlock page and error
 * pages must render even when the database is unreachable.
 */
export const getAppearanceContext = cache(async (): Promise<AppearanceContext> => {
  let appearance = DEFAULT_APPEARANCE
  let timezone = "UTC"
  try {
    const settings = await getSettings()
    appearance = settings.prefs.appearance
    timezone = settings.timezone
  } catch (err) {
    if (process.env.NODE_ENV !== "production") console.warn("Appearance fell back to defaults:", err)
  }
  const theme = serverTheme(appearance.theme)
  const now = new Date()
  const photo = theme.backdrop === "photo" ? photoForMoment(today(timezone, now), minutesOfDay(now, timezone)) : null
  return { appearance, theme, photo }
})

/**
 * Phone or desktop design for this request: your Layout setting, or the
 * device when it is "auto" (Sec-CH-UA-Mobile hint, then the user agent).
 */
export const getLayout = cache(async (): Promise<Layout> => {
  const h = await headers()
  const { appearance } = await getAppearanceContext()
  return resolveLayout(appearance.layout, { mobileHint: h.get("sec-ch-ua-mobile"), deviceType: userAgent({ headers: h }).device.type })
})
