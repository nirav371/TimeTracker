import type { Metadata } from "next"
import { WelcomeFlow } from "@/features/settings/components/welcome-flow"
import { getEnabledFeatures } from "@/features/settings/queries"

export const metadata: Metadata = { title: "Welcome" }

/** The first-visit welcome. Today sends new users here until they finish it; it stays open afterwards. */
export default async function WelcomePage() {
  const enabled = await getEnabledFeatures()
  return <WelcomeFlow captureOn={enabled.includes("capture")} />
}
