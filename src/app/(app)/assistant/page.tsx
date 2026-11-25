import type { Metadata } from "next"
import { KeyRound, ShieldCheck, Undo2 } from "lucide-react"
import { PageHeader } from "@/components/shared"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AssistantChat } from "@/features/assistant/components/assistant-chat"
import { assistantConfigured, chatState, currentConversationId } from "@/features/assistant/engine"
import { getEnabledFeatures, requireFeature } from "@/features/settings/queries"

export const metadata: Metadata = { title: "Assistant" }
// A turn can take a few tool rounds with Claude; give it room.
export const maxDuration = 120

export default async function AssistantPage({ searchParams }: PageProps<"/assistant">) {
  await requireFeature("assistant")
  const params = await searchParams
  const enabled = await getEnabledFeatures()

  if (!assistantConfigured()) {
    return (
      <>
        <PageHeader title="Assistant" description="Ask or tell in your own words; every change waits for your OK." />
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-muted-foreground" />
              Add an API key to start
            </CardTitle>
            <CardDescription>
              The assistant runs on Claude. Create a key in the Claude Console, add it as ANTHROPIC_API_KEY (in .env.local here, and in Vercel for the live app), then restart. docs/assistant.md has the steps and what it costs.
            </CardDescription>
          </CardHeader>
        </Card>
      </>
    )
  }

  const initial = await chatState(await currentConversationId())
  const query = typeof params.q === "string" && params.q.trim() ? params.q.trim().slice(0, 2000) : null

  return (
    <>
      <PageHeader title="Assistant" description="Ask about your day, or tell it what to change. Every change waits for your OK." />
      <AssistantChat
        initial={initial}
        voiceOn={enabled.includes("voice")}
        initialQuery={query}
        aside={
          <aside className="grid content-start gap-4">
            <Card size="sm">
              <CardHeader>
                <CardTitle className="text-sm">It can</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-1.5 text-sm text-muted-foreground">
                  <li>Answer questions about today, your tasks, habits and how your time went.</li>
                  <li>Add, change, plan and tick off things, using the app&apos;s own actions.</li>
                  <li>Start a timer, log a habit, set a reminder, pick your Top 3.</li>
                </ul>
              </CardContent>
            </Card>
            <Card size="sm">
              <CardContent className="grid gap-3 text-sm text-muted-foreground">
                <p className="flex gap-2">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                  Nothing changes until you press Confirm.
                </p>
                <p className="flex gap-2">
                  <Undo2 className="mt-0.5 size-4 shrink-0" />
                  Each change it made can be undone, exactly, for 30 days.
                </p>
                <p>Your messages and the data it looks up are sent to Anthropic to answer. Voice uses your browser&apos;s speech recognition.</p>
              </CardContent>
            </Card>
          </aside>
        }
      />
    </>
  )
}
