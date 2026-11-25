// The assistant's rules that don't need a server: tool names, the order tool
// results go back in, and how a chat is shown. Kept pure so they're tested.

/** Commands the assistant never offers: browser plumbing, internal bookkeeping and drag-to-reorder. */
export const HIDDEN_COMMANDS = new Set([
  "notifications.addDevice",
  "reminders.shown",
  "focus.saveSession",
  "routines.logRun",
  "habits.reorder",
  "categories.reorder",
  "routines.reorderSteps",
  "settings.updateDashboard",
  "sweep.keep",
])

/** Changes that reach outside the database (a push sent, a device forgotten), so they can't be undone. */
export const NOT_UNDOABLE = new Set(["notifications.sendTest", "notifications.removeDevice"])

/** "tasks.create" → "tasks__create": tool names allow letters, digits, _ and - only. */
export const toolNameFor = (command: string) => command.replace(".", "__")
export const commandFor = (toolName: string) => (toolName.includes("__") ? toolName.replace("__", ".") : null)

export type ActionStatus = "proposed" | "done" | "declined" | "failed" | "undone"

/** A change the assistant proposed, as the chat shows it. */
export type ChatAction = {
  id: string
  command: string
  /** The command's own title, e.g. "Create a task". */
  title: string
  /** The assistant's plain-words line, e.g. "Add “Call the bank”, due tomorrow". */
  summary: string
  status: ActionStatus
  error: string | null
  undoable: boolean
}

export type ChatLine =
  | { role: "user"; text: string; spoken?: boolean }
  | { role: "assistant"; text: string; actionIds: string[] }

/** One tool call's answer, waiting to go back with the others from the same turn. */
export type ToolAnswer = { toolUseId: string; content: string; isError?: boolean }

/** Tool calls from one assistant turn that wait for your decisions. */
export type Pending = { order: string[]; answers: ToolAnswer[] }

/**
 * All of a turn's tool results, in the order the tools were called. They go
 * back together in one message, once every proposed change has an answer;
 * null while some are still waiting.
 */
export function collectAnswers(pending: Pending, decided: ToolAnswer[]): ToolAnswer[] | null {
  const byId = new Map([...pending.answers, ...decided].map((a) => [a.toolUseId, a]))
  const all = pending.order.map((id) => byId.get(id))
  return all.every(Boolean) ? (all as ToolAnswer[]) : null
}

/** What the model hears back about a change you decided on. */
export function answerFor(status: ActionStatus, detail: { result?: unknown; error?: string | null }): Omit<ToolAnswer, "toolUseId"> {
  switch (status) {
    case "done":
      return { content: JSON.stringify({ done: true, result: detail.result ?? null }) }
    case "declined":
      return { content: "The user declined this change, so nothing was changed. Don't propose it again unless they ask." }
    case "failed":
      return { content: `It didn't work: ${detail.error ?? "unknown error"}. Nothing was changed.`, isError: true }
    default:
      return { content: "The user moved on without deciding, so nothing was changed.", isError: false }
  }
}

/** The details line under a proposal: the inputs a person can read (ids left out). */
export function readableInput(input: Record<string, unknown>): string {
  const isId = (key: string, value: unknown) => key === "id" || key.endsWith("Id") || (typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value))
  return Object.entries(input)
    .filter(([key, value]) => value !== null && value !== undefined && value !== "" && !isId(key, value) && key !== "summary")
    .map(([key, value]) => `${key.replace(/([A-Z])/g, " $1").toLowerCase()}: ${Array.isArray(value) ? value.join(", ") : typeof value === "object" ? JSON.stringify(value) : String(value)}`)
    .join(" · ")
}
