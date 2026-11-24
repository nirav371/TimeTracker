# UX and visual design research

**Direction (decided 2026-11-22): clean and minimal.** You get every feature, but each screen has one clear job, motivation stays quiet, and anything you don't use can be switched off.

Grades follow the [scale in the README](README.md#method). DOIs were checked against Crossref and resolve at doi.org.

## 1. Perception and interaction research

| Principle | Source | Finding | Grade | What TimeTracker does |
|---|---|---|---|---|
| **Hick–Hyman law** (choice time) | Hick (1952), *QJEP* 4(1) · [10.1080/17470215208416600](https://doi.org/10.1080/17470215208416600); Hyman (1953), *JEP* 45(3) · [10.1037/h0056940](https://doi.org/10.1037/h0056940) | Decision time grows roughly with the logarithm of the number of equally likely choices. | A | Few top-level navigation groups and few dashboard modules. Rarely used options go one level down. |
| **Fitts's law** (pointing) | Fitts (1954), *JEP* 47(6) · [10.1037/h0055392](https://doi.org/10.1037/h0055392) | The bigger and closer the target, the faster you hit it. | A | Large habit checkboxes and capture button. Frequent actions sit near the pointer or thumb. |
| **Chunking** | Miller (1956), *Psych Review* 63(2) · [10.1037/h0043158](https://doi.org/10.1037/h0043158) | Immediate memory is limited, and grouping extends it. Cowan (2001) revised the capacity to about 4. | B | Group content into sections. "Seven" is not used as a rule for menu length. |
| **Isolation effect** | von Restorff (1933), *Psychologische Forschung* 18 · [10.1007/BF02409636](https://doi.org/10.1007/BF02409636) | The item that differs from the rest is remembered best. | A | The single accent colour marks only the one thing that matters on each screen. |
| **Aesthetic-usability** | Kurosu & Kashimura (1995) · [10.1145/223355.223680](https://doi.org/10.1145/223355.223680); Tractinsky, Katz & Ikar (2000), *Interacting with Computers* 13(2) · [10.1016/S0953-5438(00)00031-X](https://doi.org/10.1016/S0953-5438(00)00031-X) | People judge good-looking interfaces as more usable, even after using them. Replications are mixed. | B | A polished finish, but real friction is still tested and fixed rather than hidden. |
| **Response time** | Nielsen (1993), [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/); Doherty & Thadhani (1982), IBM report | Under 0.1 s feels instant, 1 s keeps you in flow, 10 s is the limit of attention. Responses under about 400 ms increase engagement. | C | Optimistic updates for checks, toggles and timers. Skeleton loaders only after 1 s; progress bars beyond 10 s. |
| **Calm technology** | Weiser & Brown (1997), in *Beyond Calculation* · [10.1007/978-1-4612-0685-9_6](https://doi.org/10.1007/978-1-4612-0685-9_6) | Good technology informs from the periphery and comes to the centre only when you need to act. | C | Progress, quote and timer stay passive. Only reminders you set may interrupt. |
| **Display polarity** | Piepenbrock, Mayr, Mund & Buchner (2013), *Ergonomics* 56(7) · [10.1080/00140139.2013.790485](https://doi.org/10.1080/00140139.2013.790485) | Dark text on a light background gave better visual acuity and proofreading, for younger and older adults. | B | Follow the system theme, falling back to light. Dark mode is a preference. |
| **Line length** | Dyson (2004), *Behaviour & IT* 23(6) · [10.1080/01449290410001715714](https://doi.org/10.1080/01449290410001715714) | Characters per line is the key variable. Long lines are read fast, but readers prefer about 55 characters. | B | Prose (reflections, the Science page) is capped at about 65 characters. Data views can run wider. |
| **Thumb reach** | Hoober (2013), [UXmatters](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) | Of 780 people touching their screens, 49% used one hand, 36% cradled the phone and 15% used two hands. | C | On mobile, capture and the main tabs sit at the bottom. |
| **Target size** | [WCAG 2.2 SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) (AA) | Targets must be at least 24×24 CSS px, or have equivalent spacing. | A | 24 px is the floor; primary targets are 40–48 px. |
| **Contrast** | [WCAG 2.2 SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) (AA) | Text needs 4.5:1, or 3:1 for large text. | A | Holds for accent text, muted text and text over photos, in both themes. |
| **Motion** | [WCAG 2.2 SC 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) (AAA) | Animation triggered by interaction must be possible to turn off. | A | Respects `prefers-reduced-motion`, plus an in-app switch. |
| **Defaults** | Johnson & Goldstein (2003), *Science* 302 · [10.1126/science.1091721](https://doi.org/10.1126/science.1091721) | Opt-out defaults produced far higher organ-donor consent than opt-in. | B | Which features ship turned on is a deliberate choice. Presets let you change it in one click. |
| **Progressive disclosure** | Nielsen (2006), [NN/g](https://www.nngroup.com/articles/progressive-disclosure/) | Show the common options and put advanced ones one level down. More than two levels hurts usability. | C | Every feature-heavy screen has a primary layer and one "Advanced" layer, never more. |
| **Gestalt grouping** | Wagemans et al. (2012), *Psych Bulletin* 138(6) · [10.1037/a0029333](https://doi.org/10.1037/a0029333) | We see things that are close together or look alike as a group. | A | Group with space instead of boxes and borders. The same role always gets the same style. |

## 2. What 11 apps teach us

| App | Borrow | Avoid |
|---|---|---|
| Sunsama | A guided planning ritual and an evening shutdown at a time you choose | Rituals that take 10–15 minutes. Ours stay under about 3 minutes, and every step can be skipped. |
| Akiflow | A command bar, plus a universal inbox that understands natural language and lets you drag items onto the calendar | Feature creep, and a command bar that only exists on desktop |
| Motion | Warning when you have planned more than fits | Rescheduling your day automatically. We suggest; we never move things without asking. |
| Todoist | Quick Add that understands natural language | Karma points that punish you for postponing |
| TickTick | Matrix, Pomodoro, habits and timeline in one app | A crowded interface and cluttered toggles |
| Toggl Track | A one-click timer. Idle time can be kept, discarded or split. | Forgotten timers. Nudge once, never nag. |
| RescueTime | A weekly report | Always-on automatic tracking, which raises privacy concerns |
| Streaks | Big tap targets and a cap on the number of habits | Anxiety about breaking streaks |
| Habitify | Morning, afternoon and evening sections. **Skip keeps the streak.** | Extra steps when setting up or reviewing |
| Structured | One vertical timeline, an inbox for unscheduled items, and energy settings tucked under Advanced | Hidden gaps in the timeline. Ours shows gaps. |
| Forest | Focus that you can see growing | Things that wither when you leave (loss aversion), and grinding for coins |

The gentlest apps (Sunsama, Structured, Toggl) motivate with **visible progress**, not points. The punitive ones (Todoist Karma, Forest) are the ones users complain about.

## 3. Clean and minimal design rules

1. **One accent colour.** It marks only the primary button, the current-time line, Top 3 and the active nav item. Everything else stays neutral. *(isolation effect)*
2. **Colour has meaning or nothing.** Red, amber and green mean status only. Accent text always has 4.5:1 contrast. *(WCAG 1.4.3)*
3. **Type scale:** 12 / 14 / **16** / 20 / 28 px, with one weight change per level. *(Gestalt similarity)*
4. **Prose up to about 65 characters wide.** Data views can be wider. *(Dyson)*
5. **Spacing on a 4 px grid in three steps:** 8 px inside a group, 24 px between groups, 48 px between sections. Space separates; borders are rare. *(Gestalt proximity)*
6. **Show 5 items, then "Show N more".** *(Hick + progressive disclosure)*
7. **Top 3 is exactly three,** and it is the only accented list on Today. *(Hick, isolation)*
8. **Navigation: Today plus four groups.** Science and Settings live in the footer. Matrix and Top 3 are views inside Tasks. *(Hick, progressive disclosure)*
9. **Capture is always one step away:** Ctrl/⌘+K on desktop, and a 48 px "+" in the centre of the mobile tab bar. *(Fitts, Hoober)*
10. **Whole rows are clickable,** with check targets of at least 24 px. *(Fitts, WCAG 2.5.8)*
11. **Empty states:** one sentence, one action, optionally a photo or quote. Never fake data. *(calm technology)*
12. **Feedback timing:** respond in under 100 ms; skeleton after 1 s; progress beyond 10 s. *(Nielsen, Doherty)*
13. **Motion:** 150–200 ms fade or slide on state changes only. `motion-safe` variants, a reduce-motion switch, and no confetti by default. *(WCAG 2.3.3)*
14. **Theme:** follow the system, light by default. Text over photos sits on a scrim with 4.5:1 contrast. *(Piepenbrock, WCAG)*
15. **Settings › Features:** a preset at the top (Minimal, Recommended, Everything), one card per navigation group, and one "Advanced" disclosure per feature, never deeper. *(defaults, progressive disclosure)*
16. **Motivation lives at the edge of the screen:** "3 of 5", thin rings, streaks that respect rest days, and Skip that keeps a streak. No point losses, nothing withers, no guilt-trip copy. *(calm technology; see the motivation research in 01)*
17. **Reminders are opt-in,** apart from one plan-the-day nudge and one shutdown nudge, limited to working hours, with snooze and "done for today". *(calm technology, defaults)*

## 4. Navigation

```
Today                     dashboard: Guide, Now/Next, Top 3, habits row, time today, quote + photo
Plan     Planner · Tasks (List | Matrix | Top 3) · Inbox
Track    Time log · Focus · Habits · Routines
Reflect  Review · Shutdown · Gratitude · WOOP · Insights
───────
Science · Settings
Mobile tabs:  Today · Plan · [+] · Track · Reflect
```

The groups follow the daily loop of **plan → do → reflect**, so each one answers the question "which stage of my day am I in?". Today plus four groups keeps the top level quick to scan. Matrix and Top 3 are different ways of looking at the same tasks, so they live as views inside Tasks. Turning a feature off removes its item. A group with nothing left in it disappears.

## Sources for the benchmark
- Sunsama: [features](https://www.sunsama.com/features/daily-planning-and-shutdown) · [review](https://www.asianefficiency.com/schedule-management/sunsama-review/)
- Akiflow: [command bar](https://akiflow.com/features/command-bar/)
- Motion: [calendar](https://usemotion.com/calendar) · [G2 reviews](https://www.g2.com/products/motionapp/reviews)
- Todoist: [Karma](https://todoist.com/karma?lang=en)
- TickTick: [features](https://ticktick.com/features)
- Toggl Track: [review](https://clickup.com/blog/toggl-review/)
- RescueTime: [features](https://www.rescuetime.com/features)
- Streaks: [App Store](https://apps.apple.com/us/app/streaks/id963034692)
- Habitify: [help centre](https://intercom.help/habitify-app/en/articles/12520095-understanding-your-journal-view-ios-android-apps)
- Structured: [App Store](https://apps.apple.com/app/structured-daily-planner/id1499198946)
- Forest: [App Store](https://apps.apple.com/us/app/id866450515)
