import type { Metadata } from "next"
import { WhyThisWorks } from "@/components/science/why-this-works"
import { getLayout } from "@/features/settings/appearance"
import { WelcomeFlow } from "@/features/settings/components/welcome-flow"
import { getEnabledFeatures, getSettings } from "@/features/settings/queries"
import { matchingPreset } from "@/lib/features"
import { timeZoneOptions } from "@/lib/time"

export const metadata: Metadata = { title: "Welcome" }

/**
 * The first-visit welcome. Today sends new users here until they finish or
 * skip it; afterwards it stays reachable from Settings.
 */
export default async function WelcomePage() {
  const [settings, enabled, layout] = await Promise.all([getSettings(), getEnabledFeatures(), getLayout()])
  const { features, prefs, ...core } = settings
  return (
    <WelcomeFlow
      layout={layout}
      enabled={enabled}
      settings={core}
      timezones={timeZoneOptions(core.timezone)}
      theme={prefs.appearance.theme}
      preset={matchingPreset(features)}
      shortcuts={prefs.appearance.shortcuts}
      presetWhy={<WhyThisWorks ids={["defaults-effect"]} />}
      captureWhy={<WhyThisWorks ids={["risko-gilbert-2016-cognitive-offloading", "masicampo-baumeister-2011-plan-making"]} />}
    />
  )
}
