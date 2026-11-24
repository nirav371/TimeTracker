import type { Metadata } from "next"
import { PageHeader } from "@/components/shared"
import { SegmentLinks } from "@/components/segment-links"
import { getEnabledFeatures, getSettings, listCategories } from "@/features/settings/queries"
import { TaskMatrix } from "@/features/tasks/components/task-matrix"
import { listDoneTasks, listLetGoTasks, listOpenTasks } from "@/features/tasks/queries"
import { LetGoList } from "@/features/tasks/components/let-go-list"
import { TaskList } from "@/features/tasks/components/task-list"
import { NewTaskButton } from "@/features/tasks/components/new-task-button"
import { CategoryFilter } from "@/features/tasks/components/category-filter"
import { today as todayIn } from "@/lib/time"
import { PageQuote } from "@/components/quotes/page-quote"
import { WhyThisWorks } from "@/components/science/why-this-works"

export const metadata: Metadata = { title: "Tasks" }

const VIEWS = {
  today: { label: "Today", empty: "Nothing due today or overdue." },
  inbox: { label: "No date", empty: "Tasks without a due date land here." },
  upcoming: { label: "Upcoming", empty: "Nothing scheduled for later." },
  matrix: { label: "Matrix", empty: "" },
  done: { label: "Done", empty: "Completed tasks will show up here." },
} as const
type View = keyof typeof VIEWS

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const params = await searchParams
  const enabled = await getEnabledFeatures()
  const views = (Object.keys(VIEWS) as View[]).filter((v) => v !== "matrix" || enabled.includes("matrix"))
  const view: View = typeof params.view === "string" && views.includes(params.view as View) ? (params.view as View) : "today"
  const categoryId = typeof params.cat === "string" ? params.cat : null

  const [settings, categories, open, done, letGo] = await Promise.all([
    getSettings(),
    listCategories(),
    listOpenTasks(),
    view === "done" ? listDoneTasks() : Promise.resolve([]),
    view === "done" ? listLetGoTasks() : Promise.resolve([]),
  ])
  const today = todayIn(settings.timezone)

  const byView: Record<View, typeof open> = {
    today: open.filter((t) => t.dueDate && t.dueDate <= today),
    inbox: open.filter((t) => !t.dueDate),
    upcoming: open.filter((t) => t.dueDate && t.dueDate > today),
    matrix: open,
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
          items={views.map((v) => ({
            href: href(v),
            active: v === view,
            label: (
              <>
                {VIEWS[v].label}
                {v !== "done" && v !== "matrix" && <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{byView[v].length}</span>}
              </>
            ),
          }))}
        />
        <CategoryFilter categories={categories} value={categoryId} baseHref={`/tasks?view=${view}`} />
      </div>
      {view === "matrix" ? (
        <>
          <div className="mb-4 flex justify-end">
            <WhyThisWorks ids={["zhu-2018-mere-urgency", "eisenhower-1954-urgent-important"]} label="Why a matrix" />
          </div>
          <TaskMatrix tasks={tasks} categories={categories} today={today} />
        </>
      ) : (
      <TaskList
        tasks={tasks}
        categories={categories}
        today={today}
        tz={settings.timezone}
        openTasks={open}
        emptyText={VIEWS[view].empty}
        quickAddDue={view === "done" ? undefined : view === "today" ? today : null}
      />
      )}
      {view === "done" && <LetGoList tasks={letGo} />}
      <PageQuote context="tasks" />
    </>
  )
}
