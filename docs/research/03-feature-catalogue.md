# Feature catalogue

Every feature TimeTracker has or will have, the research behind it, and whether it starts switched on. The source of truth is [`src/content/features.ts`](../../src/content/features.ts). Subplan 1 turns it into **Settings › Features**, where you can switch anything off: its navigation item and dashboard widget disappear, but its data is kept.

## Presets

Defaults strongly shape what people end up using (Johnson & Goldstein 2003), so the catalogue offers three starting points:

| Preset | What's on |
|---|---|
| **Minimal** | Dashboard, Tasks, Planner, Top 3, Capture, Time log, Focus, Habits, Review |
| **Recommended** *(default)* | Everything except Value of time and Weekly WOOP. New features arrive switched on here; switch off what you don't use. |
| **Everything** | All features |

Since you asked for everything, set your install to **Everything** and switch off whatever doesn't help after a couple of weeks.

## Features

| Feature | Key | Group | Starts | Subplan | Main research |
|---|---|---|---|---|---|
| Today dashboard | `dashboard` | Plan | always on | built | Calm technology (Weiser & Brown); progress monitoring (Harkin 2016) |
| Today follows your day | `adaptive-today` | Plan | on | 8 | Calm technology (Weiser & Brown); fewer choices (Hick–Hyman); apps rarely adapt quietly (Zhu et al. 2024) |
| Tasks | `tasks` | Plan | always on | built | Procrastination drivers (Steel 2007); resuming tasks (Ghibellini & Meier 2025) |
| Planner | `planner` | Plan | on | built | Goal setting (Locke & Latham 2002); if–then plans (Gollwitzer 1999) |
| Top 3 for today | `top3` | Plan | on | 5 | Working-memory limits (Cowan 2001, as analogy); mere urgency (Zhu et al. 2018) |
| Important / urgent matrix | `matrix` | Plan | on | 5 | Mere urgency effect (Zhu et al. 2018); Eisenhower 1954 as a rule of thumb |
| Estimate nudges | `estimates` | Plan | on | 5 | Planning fallacy (Buehler et al. 1994); unpacking (Kruger & Evans 2004); segmentation (Forsyth & Burt 2008) |
| Capture inbox | `capture` | Plan | on | 4 | Cognitive offloading (Risko & Gilbert 2016); plan-making (Masicampo & Baumeister 2011) |
| Reminders | `reminders` | Plan | on | 4, 10 | Batching (Fitz et al. 2019; Kushlev & Dunn 2015); cue-based recall (Einstein & McDaniel 1990). Subplan 10 adds push, digests and a daily limit |
| Reminders that fade | `fading-reminders` | Plan | on | 10 | Reminders hold back habits, while cues from your day build them (Stawarz 2015); reminders and streaks create dependency (Renfree 2016) |
| Routines | `routines` | Plan | on | built | Context-stable habits (Wood & Rünger 2016); endowed progress (Nunes & Drèze 2006) |
| Time log | `timelog` | Do | on | 6 | Progress monitoring, d = 0.40 (Harkin 2016); recall is unreliable (Parry 2021); day reconstruction (Kahneman 2004) |
| Focus timer | `focus` | Do | on | built | Switch costs (Rubinstein 2001); attention residue (Leroy 2009); flow (Fong 2015) |
| Play a routine | `routine-player` | Do | on | 7.5 | Context-stable cues (Wood & Rünger 2016); anchoring (Judah 2013). Design studied in [04-fabulous-study.md](04-fabulous-study.md) |
| Sound and voice in routines | `routine-sound` | Do | on | 7.5 | Natural sounds lower stress (Buxton 2021); enjoyment now predicts persistence (Woolley & Fishbach 2017) |
| Restful breaks | `rest-breaks` | Do | on | 9 | Micro-breaks (Albulescu 2022); slow breathing (Laborde 2022); nature (Kaplan 1995, Lee 2015) |
| Deep-work meter | `deep-work` | Do | on | 9 | Deliberate practice (Ericsson 1993, rule of thumb; Macnamara & Maitra 2019) |
| Value of time | `hourly-rate` | Do | **off** | 6 | DeVoe & Pfeffer 2007; Whillans 2016, 2017. Work categories only. |
| Habits | `habits` | Grow | on | built | Habit formation (Lally 2010); feedback over rewards (Deci et al. 1999) |
| When–then plans | `habit-cues` | Grow | on | 7 | If–then plans, d = .65 (Gollwitzer & Sheeran 2006; Sheeran et al. 2025); anchoring (Judah 2013) |
| Habit strength | `habit-strength` | Grow | on | 7 | Gradual automaticity, one miss is fine (Lally 2010); streak repair (Silverman & Barasch 2023) |
| Celebrations | `celebrations` | Grow | on | 7 | Enjoyment now keeps you going (Woolley & Fishbach 2017); rewards stay small, as app rewards alone don't build habits (Stawarz 2015) |
| Reviews | `review` | Grow | on | built | Control of time (Macan 1994); reflection (Di Stefano, preprint); peak-end (Alaybek 2022) |
| Evening shutdown | `shutdown` | Grow | on | 8 | Plan-making (Masicampo & Baumeister 2011); detachment (Wendsche 2017) |
| Three good things | `gratitude` | Grow | on | 8 | Gratitude, small effects (Davis 2016; Emmons & McCullough 2003) |
| Weekly WOOP plan | `woop` | Grow | **off** | 8 | Mental contrasting (Oettingen 2012); MCII meta-analysis (Wang 2021) |
| Fresh-start prompts | `fresh-start` | Grow | on | 8 | Fresh start effect (Dai, Milkman & Riis 2014) |
| Let it go | `let-go` | Grow | on | 8 | Letting go of unreachable goals and well-being (Wrosch 2003); plan-making (Masicampo & Baumeister 2011) |
| Assistant | `assistant` | Plan | on | 11 | A utility, no research claim: every change is confirmed and can be undone. Needs an Anthropic API key |
| Voice input | `voice` | Plan | on | 11 | A utility, no research claim. Uses the browser's speech recognition |
| Paths | `paths` | Grow | on | 10.5 | Gradual habit formation (Lally 2010); if–then plans (Gollwitzer & Sheeran 2006); small first steps (Fogg 2019, grade C until verified). Design studied in [04-fabulous-study.md](04-fabulous-study.md) |
| Insights | `insights` | Understand | on | built | Time management and wellbeing (Aeon 2021); time affluence (Kasser & Sheldon 2009) |
| Your best hours | `best-hours` | Understand | on | 9 | Chronotype and cognition (Schmidt 2007); synchrony effect (May et al. 1993) |
| Check-in | `checkin` | Understand | on | 9 | Naming a feeling in words (Lieberman 2007); feeds best hours |
| Guide | `guide` | Understand | on | 2 | Benefits as control and lower stress (Claessens 2007); autonomy-supportive wording (Ryan & Deci 2000) |
| Why this works | `science` | Understand | on | 2 | The whole library, with grades and failed replications shown |
| Quotes | `quotes` | Ambient | on | 3 | No research claim; a small, optional pleasure |
| Nature photos | `photos` | Ambient | on | 3 | Nature pictures and attention (Berman 2008; Lee 2015) |

## Why two features start off

- **Value of time:** even calculating an hourly wage pushes choices toward money (DeVoe & Pfeffer 2007). It is useful for "worth outsourcing?", but it should be a deliberate choice, and it never prices rest.
- **Weekly WOOP:** it works best as a guided, unhurried exercise (Wang 2021). It's a heavier ritual than the default weekly review, so it is opt-in.
