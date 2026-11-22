// Two designs, one brain. A phone gets the phone design (thumb-first, one
// hand, bottom sheets); everything else gets the desktop design (sidebar, rail,
// keyboard). Data, commands and preferences are shared; only the views differ.
// Tablets get desktop with touch support. You can force either in
// Settings › Appearance › Layout.

export const LAYOUT_CHOICES = ["auto", "phone", "desktop"] as const
export type LayoutChoice = (typeof LAYOUT_CHOICES)[number]
export type Layout = "phone" | "desktop"

export type DeviceHints = {
  /** The Sec-CH-UA-Mobile client hint: "?1" on phones in Chromium browsers. */
  mobileHint: string | null
  /** Device type parsed from the user agent ("mobile", "tablet", …). */
  deviceType: string | undefined
}

export function resolveLayout(choice: LayoutChoice, hints: DeviceHints): Layout {
  if (choice !== "auto") return choice
  return hints.mobileHint === "?1" || hints.deviceType === "mobile" ? "phone" : "desktop"
}
