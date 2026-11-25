// Paths: short guided programs, one small habit at a time (Subplan 10.5).
// Written in our own words. Each step is a short lesson citing studies from
// the science library (src/content/science.ts), one setup action that lands
// in your inbox, and one small habit with a goal for the week. The next step
// opens when the goal is met; you can also skip ahead, pause, or follow two
// paths at once.

export type PathHabit = {
  name: string
  /** The moment after "After I…", e.g. "get out of bed". */
  cue: string | null
  /** Done right after the previous step's habit (habit stacking) while it exists; otherwise `cue` is used. */
  stack?: boolean
  /** The smallest version that still counts. */
  tiny: string | null
}

export type PathStep = {
  id: string
  title: string
  /** About 100–160 words. */
  lesson: string
  /** Science library ids the lesson cites. */
  science: string[]
  /** One thing to set up once; it goes to your inbox. */
  setup: string
  habit: PathHabit
  /** Days done in a week that open the next step. */
  goal: number
}

export type Path = {
  id: string
  title: string
  summary: string
  /** Colour of the habits it creates. */
  color: string
  steps: PathStep[]
}

export const PATHS: Path[] = [
  {
    id: "calm-morning",
    title: "A calm morning",
    summary: "Small habits that make mornings steadier, added one at a time and joined into a routine.",
    color: "#eda100",
    steps: [
      {
        id: "morning-water",
        title: "Start with a glass of water",
        lesson:
          "The surest way to build a habit is to start with something almost too small to skip, and to do it at the same moment every day. Researchers who boiled habit advice down put it in one line: choose a small action, repeat it in the same context, and it becomes automatic (Gardner 2012). A glass of water after you get up fits well: it takes a minute and needs no willpower. When people built new daily habits, they grew more automatic along a curve that levels off, often over about two months, and missing a single day made no real difference (Lally 2010). So aim for most days, not every day, and let a missed morning be just that.",
        science: ["gardner-2012-making-health-habitual", "lally-2010-habit-formation"],
        setup: "Put a glass by the kettle or your bed tonight.",
        habit: { name: "Glass of water", cue: "get out of bed", tiny: "A few sips" },
        goal: 3,
      },
      {
        id: "morning-outside",
        title: "A minute outside",
        lesson:
          "Now give your new habit a partner. A habit is easiest to build when it follows something you already do, because the first action becomes the cue for the second. People told to floss right after brushing their teeth, rather than before, built a stronger flossing habit and still flossed more eight months later (Judah 2013). Habits work by linking an action to its context, so once the link forms, the context starts the action without a decision (Wood & Neal 2007). Let finishing your glass of water be the cue to open a curtain or step outside and look at the sky or a tree for a minute. Even a 40-second view of greenery has been found to reduce attention slips afterwards (Lee 2015).",
        science: ["judah-2013-anchoring", "wood-neal-2007-habit-goal", "lee-2015-green-micro-break"],
        setup: "Pick the window or doorstep you'll use, and clear the way to it.",
        habit: { name: "A minute outside", cue: "finish my glass of water", stack: true, tiny: "One look out of the window" },
        goal: 3,
      },
      {
        id: "morning-top3",
        title: "Pick your Top 3",
        lesson:
          "With the body awake, give the day a direction before messages start pulling at it. Make the choice small and concrete: three things that would make today a good day. Specific goals lead to better results than a vague \"do my best\" (Locke & Latham 2002). Then decide when and where you'll start the first one. A plan in the form \"when this happens, I will do that\" hands control to the moment itself, so the situation prompts the action almost automatically (Gollwitzer 1999). Use the Top 3 on Today, and say the first item's start as a when–then: \"When I sit down with my tea, I'll open the report.\"",
        science: ["locke-latham-2002-goal-setting", "gollwitzer-1999-implementation-intentions"],
        setup: "Decide where you'll sit to plan each morning.",
        habit: { name: "Pick today's Top 3", cue: "sit down with my first drink", stack: true, tiny: "Pick just the first one" },
        goal: 3,
      },
      {
        id: "morning-routine",
        title: "Make it a routine, and keep it kind",
        lesson:
          "You now have three small habits in a row. Join them into a routine, so the whole morning starts with one decision: press play, and each step leads to the next. Some mornings will go wrong. What you do next matters more than the miss: students who forgave themselves for procrastinating procrastinated less the next time (Wohl 2010), and after a setback a self-compassionate stance made people more motivated to improve, not less (Breines & Chen 2012). So on a hard morning, do the tiny version of each step, or let it go and start again tomorrow. One missed day doesn't undo a habit (Lally 2010).",
        science: ["wohl-2010-self-forgiveness", "breines-chen-2012-self-compassion", "lally-2010-habit-formation"],
        setup: "Create a Morning routine in Routines with these three habits as its steps.",
        habit: { name: "Morning routine", cue: "get out of bed", tiny: "Just the glass of water" },
        goal: 4,
      },
    ],
  },
  {
    id: "deep-work",
    title: "Deep work",
    summary: "Give the work that matters your best attention, protect it from interruptions, and rest well between bouts.",
    color: "#4a3aa7",
    steps: [
      {
        id: "deep-one-session",
        title: "One protected session",
        lesson:
          "Deep work goes best with a clear goal and a task that stretches you without overwhelming you; across 28 studies, those conditions went with flow (Fong 2015). Start with one session a day. Choose the task before you begin, write what \"done\" looks like for this session, and work on only that until the timer ends. The length is yours: a controlled comparison found no advantage for the classic 25-minute block over breaks people chose themselves. Start with what feels doable and let it grow. More is not always better either: experts are thought to sustain only about four hours of truly focused practice a day (Ericsson 1993).",
        science: ["fong-2015-flow-meta", "myth-pomodoro-25", "ericsson-1993-deliberate-practice"],
        setup: "Choose tomorrow's session task now and write down what done looks like.",
        habit: { name: "One focus session", cue: "start work", tiny: "10 focused minutes" },
        goal: 3,
      },
      {
        id: "deep-resume",
        title: "Leave a note when you stop",
        lesson:
          "When you stop in the middle of something, part of your attention stays with it, and the next task suffers (Leroy 2009). A simple fix is a ready-to-resume note: before you switch, take a minute to write where you are and what you'll do first when you come back. In experiments, this quick plan reduced that leftover attention and protected performance on the next task (Leroy & Glomb 2018). It also makes starting again easier, because the first step is already decided. Make it the last thing you do in each focus session: a line or two in the task's notes or your inbox.",
        science: ["leroy-2009-attention-residue", "leroy-glomb-2018-ready-to-resume"],
        setup: "Decide where your notes will go: the task's notes or your inbox.",
        habit: { name: "Ready-to-resume note", cue: "finish a focus session", stack: true, tiny: "One line" },
        goal: 3,
      },
      {
        id: "deep-batch",
        title: "Messages at set times",
        lesson:
          "Every check of email or chat is a small interruption, and they add up. People who were interrupted still finished their work, but felt more stress, frustration and time pressure (Mark 2008). In a week-long experiment, checking email three times a day lowered daily stress compared with checking whenever (Kushlev & Dunn 2015). Pick two or three times that suit your work, perhaps late morning, after lunch and before you finish, and check then. In between, close the tabs and let messages wait. If your work truly needs faster replies, keep the idea and shorten the gaps.",
        science: ["mark-2008-interrupted-work", "kushlev-dunn-2015-email"],
        setup: "Choose your message times, and turn off one notification you don't need.",
        habit: { name: "Messages at set times", cue: null, tiny: "Wait for the next set time, once" },
        goal: 3,
      },
      {
        id: "deep-rest",
        title: "Rest between sessions",
        lesson:
          "Focus lasts longer when you rest well between bouts. Short breaks of a few minutes reliably raise energy and reduce fatigue, even if their effect on output is small (Albulescu 2022). The best breaks take you away from work: a walk, a stretch, a look outside, a few slow breaths. Also notice when you focus best. Attention and memory shift across the day depending on your body clock (Schmidt 2007), and Your best hours on Insights shows yours once you've rated a few sessions. Give your hardest work those hours, and your easier work the rest.",
        science: ["albulescu-2022-micro-breaks", "schmidt-2007-time-of-day"],
        setup: "Look at Your best hours on Insights and keep one of them for deep work.",
        habit: { name: "A real break after focus", cue: "finish a focus session", tiny: "Three slow breaths" },
        goal: 3,
      },
    ],
  },
  {
    id: "winding-down",
    title: "Winding down",
    summary: "End the workday on purpose, switch off, and give the evening back to yourself.",
    color: "#2a78d6",
    steps: [
      {
        id: "wind-close",
        title: "Close the day",
        lesson:
          "Unfinished tasks tend to follow you home as thoughts that won't settle. In experiments, making a specific plan for an unfinished goal removed those intrusive thoughts and their drag on other tasks (Masicampo & Baumeister 2011). You don't have to finish everything, only decide where each open item goes. That is what Close the day does: it credits what got done, gives each open task a place (tomorrow, later, or let go) and picks tomorrow's Top 3. It takes a few minutes. Do it at the same point each day, as the last act of work, so the plan becomes the signal that work is over.",
        science: ["masicampo-baumeister-2011-plan-making"],
        setup: "Pick the time your workday ends and add it to your calendar.",
        habit: { name: "Close the day", cue: "finish work", tiny: "Just pick tomorrow's first task" },
        goal: 3,
      },
      {
        id: "wind-detach",
        title: "Switch off from work",
        lesson:
          "Recovery after work comes in a few forms: switching off mentally, relaxing, learning something unrelated, and having control over your own time (Sonnentag & Fritz 2007). Switching off has the strongest evidence: across 91 samples, people who detached from work in their free time were less exhausted, slept better and even did better at work (Wendsche 2017). Make the end of the workday visible: close the laptop, put work apps out of sight, change clothes or take a short walk. Then spend twenty minutes on something you enjoy that has nothing to do with work.",
        science: ["sonnentag-fritz-2007-recovery", "wendsche-2017-detachment-meta"],
        setup: "Choose one thing that will mark the end of work, like a walk or a change of clothes.",
        habit: { name: "20 minutes just for me", cue: "close the day", stack: true, tiny: "Five minutes" },
        goal: 3,
      },
      {
        id: "wind-good-things",
        title: "Three good things",
        lesson:
          "Before bed, write down three things that went well today and why. In a placebo-controlled study, people who did this each evening were happier and less depressed for months afterwards (Seligman 2005). A later review is more modest: gratitude exercises help a little compared with doing nothing, and about as much as other active exercises (Davis 2016). That is still worth two minutes. Keep them small and specific: a good coffee, a kind message, a task finished. Three good things in Close the day keeps them for you.",
        science: ["seligman-2005-three-good-things", "davis-2016-gratitude-meta"],
        setup: "Keep TimeTracker on your home screen, or a notebook by your bed.",
        habit: { name: "Three good things", cue: "get ready for bed", tiny: "One good thing" },
        goal: 3,
      },
      {
        id: "wind-bedtime",
        title: "A steady wind-down time",
        lesson:
          "Sleep finishes the day's recovery, and losing it hurts attention more than almost anything: in a review of 70 studies, short-term sleep loss had large effects on simple attention (Lim & Dinges 2010). A regular wind-down time helps you protect it. Pick a time to start getting ready for bed and keep it most nights, so the time itself becomes the cue, the way context sets off any habit (Wood & Neal 2007). Then wind down in whatever way calms you: dim lights, a book, your three good things. If a night runs late, start again the next evening.",
        science: ["lim-dinges-2010-sleep", "wood-neal-2007-habit-goal"],
        setup: "Choose your wind-down time and set a quiet alarm for it.",
        habit: { name: "Start winding down", cue: null, tiny: "Dim the lights" },
        goal: 4,
      },
    ],
  },
]

export const PATH_IDS = PATHS.map((p) => p.id) as [string, ...string[]]

export function findPath(id: string): Path | undefined {
  return PATHS.find((p) => p.id === id)
}
