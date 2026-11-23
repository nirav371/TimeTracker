import type { Metadata } from "next"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"
import { PageHeader } from "@/components/shared"
import { SegmentLinks } from "@/components/segment-links"
import { InboxList } from "@/features/captures/components/inbox-list"
import { NotesBoard } from "@/features/captures/components/notes-board"
import { RemindersList } from "@/features/captures/components/reminders-list"
import { listCaptures, listOpenReminders } from "@/features/captures/queries"
import { getEnabledFeatures, getSettings, requireFeature } from "@/features/settings/queries"

export const metadata: Metadata = { title: "Inbox" }

const TABS = {
  inbox: { label: "Inbox", description: "Everything you wrote down and haven't sorted yet. Sort each one in a tap.", science: ["risko-gilbert-2016-cognitive-offloading", "masicampo-baumeister-2011-plan-making"] },
  notes: { label: "Notes", description: "Ideas, lists and things to remember, kept in one place.", science: ["risko-gilbert-2016-cognitive-offloading"] },
  reminders: { label: "Reminders", description: "A nudge at the right moment, for anything you need to do later.", science: ["einstein-mcdaniel-1990-prospective-memory", "fitz-2019-batching"] },
} as const
type Tab = keyof typeof TABS

export default async function InboxPage({ searchParams }: PageProps<"/inbox">) {
  await requireFeature("capture")
  const params = await searchParams
  const [settings, enabled] = await Promise.all([getSettings(), getEnabledFeatures()])
  const canRemind = enabled.includes("reminders")
  const tabs = (Object.keys(TABS) as Tab[]).filter((t) => t !== "reminders" || canRemind)
  const tab: Tab = typeof params.tab === "string" && tabs.includes(params.tab as Tab) ? (params.tab as Tab) : "inbox"
  const tz = settings.timezone
  const renderedAt = new Date()

  const [inbox, notes, reminders] = await Promise.all([listCaptures("inbox"), listCaptures("note"), canRemind ? listOpenReminders() : Promise.resolve([])])
  const counts: Record<Tab, number> = { inbox: inbox.length, notes: notes.length, reminders: reminders.length }

  return (
    <>
      <PageHeader title={TABS[tab].label} description={TABS[tab].description} actions={<WhyThisWorks ids={[...TABS[tab].science]} />} />
      <SegmentLinks
        className="mb-6 max-w-full overflow-x-auto"
        items={tabs.map((t) => ({ href: `/inbox?tab=${t}`, label: counts[t] ? `${TABS[t].label} · ${counts[t]}` : TABS[t].label, active: t === tab }))}
      />
      {tab === "inbox" && <InboxList items={inbox} tz={tz} renderedAt={renderedAt} canRemind={canRemind} />}
      {tab === "notes" && <NotesBoard notes={notes} tz={tz} renderedAt={renderedAt} canRemind={canRemind} />}
      {tab === "reminders" && <RemindersList reminders={reminders} tz={tz} renderedAt={renderedAt} />}
      <PageQuote context="tasks" />
    </>
  )
}
