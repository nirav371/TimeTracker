// The feature catalogue: every capability TimeTracker has or will have, with
// the subplan that builds it (see docs/roadmap.md) and whether it starts on.
// Subplan 1 turns this into Settings › Features. Research links live on the
// science entries (`appliesTo`), so each feature's "Why this works" is derived.

export const FEATURE_GROUPS = ["Plan", "Do", "Grow", "Understand", "Ambient"] as const
export type FeatureGroup = (typeof FEATURE_GROUPS)[number]

export type Feature = {
  key: string
  label: string
  description: string
  group: FeatureGroup
  /** Default state for a new install. Defaults strongly shape behaviour, so they are chosen deliberately. */
  defaultOn: boolean
  /** Core features cannot be switched off. */
  locked?: boolean
  /** Roadmap subplan that builds it; 0 means it already exists. */
  subplan: number
}

export const FEATURES = [
  // Plan
  { key: "dashboard", label: "Today dashboard", description: "One calm page that brings everything together.", group: "Plan", defaultOn: true, locked: true, subplan: 0 },
  { key: "adaptive-today", label: "Today follows your day", description: "Shows what fits the morning, daytime or evening; everything else is one tap away.", group: "Plan", defaultOn: true, subplan: 8 },
  { key: "tasks", label: "Tasks", description: "Everything you need to do, with due dates and estimates.", group: "Plan", defaultOn: true, locked: true, subplan: 0 },
  { key: "planner", label: "Planner", description: "Give tasks a time on a day or week grid.", group: "Plan", defaultOn: true, subplan: 0 },
  { key: "top3", label: "Top 3 for today", description: "Pick the three things that would make today a success.", group: "Plan", defaultOn: true, subplan: 5 },
  { key: "matrix", label: "Important / urgent matrix", description: "Sort tasks so urgent trivia does not crowd out what matters.", group: "Plan", defaultOn: true, subplan: 5 },
  { key: "estimates", label: "Estimate nudges", description: "Suggests realistic durations from how long your tasks really take.", group: "Plan", defaultOn: true, subplan: 5 },
  { key: "capture", label: "Capture inbox", description: "Jot down notes and pending work from anywhere, sort them later.", group: "Plan", defaultOn: true, subplan: 4 },
  { key: "reminders", label: "Reminders", description: "Gentle, batched reminders for what you planned.", group: "Plan", defaultOn: true, subplan: 4 },
  { key: "assistant", label: "Assistant", description: "Ask or tell in your own words, typed or spoken. It proposes each change for you to confirm, and any change can be undone. Needs an Anthropic API key.", group: "Plan", defaultOn: true, subplan: 11 },
  { key: "voice", label: "Voice input", description: "Speak to the assistant instead of typing, using your browser's speech recognition.", group: "Plan", defaultOn: true, subplan: 11 },
  { key: "fading-reminders", label: "Reminders that fade", description: "A habit's reminder steps back as the habit grows stronger, so you don't come to depend on it.", group: "Plan", defaultOn: true, subplan: 10 },
  { key: "routines", label: "Routines", description: "Reusable sequences, like a morning routine, applied in one tap.", group: "Plan", defaultOn: true, subplan: 0 },

  // Do
  { key: "timelog", label: "Time log", description: "Track where your time really goes: timer, manual entries and gap filling.", group: "Do", defaultOn: true, subplan: 6 },
  { key: "focus", label: "Focus timer", description: "Pomodoro-style sessions that count as tracked time.", group: "Do", defaultOn: true, subplan: 0 },
  { key: "routine-player", label: "Play a routine", description: "Run a routine full screen, one step at a time, each with its own countdown.", group: "Do", defaultOn: true, subplan: 7.5 },
  { key: "routine-sound", label: "Sound and voice in routines", description: "A soft nature sound for each step, and steps read aloud. Either can be switched off in the player.", group: "Do", defaultOn: true, subplan: 7.5 },
  { key: "rest-breaks", label: "Restful breaks", description: "Break screen with a nature view and paced breathing.", group: "Do", defaultOn: true, subplan: 9 },
  { key: "deep-work", label: "Deep-work meter", description: "Shows how much focused work you have done against a sustainable daily limit.", group: "Do", defaultOn: true, subplan: 9 },
  { key: "hourly-rate", label: "Value of time", description: "Shows what your work time is worth at your hourly rate. Never applied to rest or leisure.", group: "Do", defaultOn: false, subplan: 6 },

  // Grow
  { key: "habits", label: "Habits", description: "Daily habits with check-offs, streaks and a heatmap.", group: "Grow", defaultOn: true, subplan: 0 },
  { key: "habit-cues", label: "When–then plans", description: "Attach each habit to a cue: \"After coffee, I will…\".", group: "Grow", defaultOn: true, subplan: 7 },
  { key: "habit-strength", label: "Habit strength", description: "Tracks how automatic a habit is becoming. One missed day is fine.", group: "Grow", defaultOn: true, subplan: 7 },
  { key: "celebrations", label: "Celebrations", description: "A brief, quiet moment when your Top 3 or the day's habits are done. Follows reduce motion.", group: "Grow", defaultOn: true, subplan: 7 },
  { key: "review", label: "Reviews", description: "Daily and weekly reflection with your numbers pre-filled.", group: "Grow", defaultOn: true, subplan: 0 },
  { key: "shutdown", label: "Evening shutdown", description: "Close the day: plan tomorrow so open loops stop nagging.", group: "Grow", defaultOn: true, subplan: 8 },
  { key: "gratitude", label: "Three good things", description: "End the day by noting three things that went well.", group: "Grow", defaultOn: true, subplan: 8 },
  { key: "woop", label: "Weekly WOOP plan", description: "Wish, Outcome, Obstacle, Plan: a research-tested way to set the week's goal.", group: "Grow", defaultOn: false, subplan: 8 },
  { key: "fresh-start", label: "Fresh-start prompts", description: "Invites a reset on Mondays, the 1st of the month and other new beginnings.", group: "Grow", defaultOn: true, subplan: 8 },
  { key: "let-go", label: "Let it go", description: "In the weekly review, old tasks and stale inbox items come up one at a time: keep, schedule or let go.", group: "Grow", defaultOn: true, subplan: 8 },
  { key: "paths", label: "Paths", description: "Short guided programs: a small habit at a time, with a lesson and one setup step each. Go at your own pace.", group: "Grow", defaultOn: true, subplan: 10.5 },

  // Understand
  { key: "insights", label: "Insights", description: "Planned vs actual, goals, focus and habits over any range.", group: "Understand", defaultOn: true, subplan: 0 },
  { key: "best-hours", label: "Your best hours", description: "Finds the hours of the day when you focus best, from your own data.", group: "Understand", defaultOn: true, subplan: 9 },
  { key: "checkin", label: "Check-in", description: "One tap for mood and energy, in words. Feeds Insights and your best hours.", group: "Understand", defaultOn: true, subplan: 9 },
  { key: "guide", label: "Guide", description: "A short \"what next\" suggestion on the dashboard, each with its reason.", group: "Understand", defaultOn: true, subplan: 2 },
  { key: "science", label: "Why this works", description: "Small notes naming the research behind each feature, plus the Science page.", group: "Understand", defaultOn: true, subplan: 2 },

  // Ambient
  { key: "quotes", label: "Quotes", description: "A short quote that changes daily and fits the page.", group: "Ambient", defaultOn: true, subplan: 3 },
  { key: "photos", label: "Nature photos", description: "A calm nature photo that follows the time of day.", group: "Ambient", defaultOn: true, subplan: 3 },
] as const satisfies readonly Feature[]

export type FeatureKey = (typeof FEATURES)[number]["key"]

export const FEATURE_KEYS = FEATURES.map((f) => f.key) as readonly FeatureKey[]

// One-click starting points for Settings › Features. "Recommended" (key
// `balanced`) is the default install: every feature whose defaultOn is true.
// New features ship on in it; anything you don't use, you switch off.
export const FEATURE_PRESETS = {
  minimal: ["dashboard", "tasks", "planner", "top3", "capture", "timelog", "focus", "habits", "review"],
  balanced: FEATURES.filter((f) => f.defaultOn).map((f) => f.key),
  everything: FEATURE_KEYS,
} satisfies Record<string, readonly FeatureKey[]>

export type FeaturePreset = keyof typeof FEATURE_PRESETS
