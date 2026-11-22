import type { Metadata } from "next"
import { PageHeader } from "@/components/shared"
import { SegmentLinks } from "@/components/segment-links"
import { getSettings, listCategories } from "@/features/settings/queries"
import { listDoneTasks, listOpenTasks } from "@/features/tasks/queries"
import { TaskList } from "@/features/tasks/components/task-list"
import { NewTaskButton } from "@/features/tasks/components/new-task-button"
import { CategoryFilter } from "@/features/tasks/components/category-filter"
import { today as todayIn } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Tasks" }

const VIEWS = {
  today: { label: "Today", empty: "Nothing due today or overdue." },
  inbox: { label: "Inbox", empty: "Inbox zero. Tasks without a due date land here." },
  upcoming: { label: "Upcoming", empty: "Nothing scheduled for later." },
  done: { label: "Done", empty: "Completed tasks will show up here." },
} as const
type View = keyof typeof VIEWS

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const params = await searchParams
  const view: View = typeof params.view === "string" && params.view in VIEWS ? (params.view as View) : "today"
  const categoryId = typeof params.cat === "string" ? params.cat : null

  const [settings, categories, open, done] = await Promise.all([
    getSettings(),
    listCategories(),
    listOpenTasks(),
    view === "done" ? listDoneTasks() : Promise.resolve([]),
  ])
  const today = todayIn(settings.timezone)

  const byView: Record<View, typeof open> = {
    today: open.filter((t) => t.dueDate && t.dueDate <= today),
    inbox: open.filter((t) => !t.dueDate),
    upcoming: open.filter((t) => t.dueDate && t.dueDate > today),
    done,
  }
  const tasks = byView[view].filter((t) => !categoryId || t.categoryId === categoryId)
  const href = (v: View, cat = categoryId) => `/tasks?view=${v}${cat ? `&cat=${cat}` : ""}`

  return (
    <>
      <PageHeader title="Tasks" description="Capture everything, then give the important things a slot in your day." actions={
          <>
            <WhyThisWorks ids={["masicampo-baumeister-2011-plan-making", "zhu-2018-mere-urgency", "steel-2007-procrastination-meta"]} />
            <NewTaskButton categories={categories} />
          </>
        } />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentLinks
          className="max-w-full overflow-x-auto"
          items={(Object.keys(VIEWS) as View[]).map((v) => ({
            href: href(v),
            active: v === view,
            label: (
              <>
                {VIEWS[v].label}
                {v !== "done" && <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{byView[v].length}</span>}
              </>
            ),
          }))}
        />
        <CategoryFilter categories={categories} value={categoryId} baseHref={`/tasks?view=${view}`} />
      </div>
      <TaskList
        tasks={tasks}
        categories={categories}
        today={today}
        tz={settings.timezone}
        openTasks={open}
        emptyText={VIEWS[view].empty}
        quickAddDue={view === "done" ? undefined : view === "today" ? today : null}
      />
      <PageQuote context="tasks" />
    </>
  )
}
