# Decisions after the research

| # | Decision | Why |
|---|---|---|
| 1 | **Visual direction: clean and minimal.** Neutral surfaces, one indigo accent used only for the single most important action, Geist type on a 12/14/16/20/28 scale, space instead of borders. | Your choice (2026-11-22). Backed by the isolation effect, Hick's law, Gestalt grouping and calm technology ([02](02-ux-and-visual-design.md)). |
| 2 | **Navigation: Today + Plan · Track · Reflect, with Science and Settings in the footer.** On mobile: Today · Plan · **+** · Track · Reflect. Matrix and Top 3 are views inside Tasks. | Follows the daily loop of plan, do, reflect, and keeps the top level small ([02 §4](02-ux-and-visual-design.md#4-navigation)). |
| 3 | **Motivation through visible progress, never points.** No badges, coins or withering trees. Habit strength is shown as "12 of the last 14 days", streaks get a grace day, and misses are worded kindly. | Rewards undermine intrinsic motivation, while informative feedback helps (Deci et al. 1999). Streak repair softens the drop after a break (Silverman & Barasch 2023). Self-compassion fuels improvement (Breines & Chen 2012). |
| 4 | **Promise control and calm, not output.** The daily review asks "how in control of your time did you feel?". | Time management helps wellbeing and control more reliably than performance (Macan 1994; Claessens 2007; Aeon 2021). |
| 5 | **Never manufacture urgency.** No fake countdowns or red badges on trivia; importance is shown explicitly. | Mere urgency effect (Zhu et al. 2018). |
| 6 | **Estimates connect to the time log.** | The planning fallacy is corrected by your own history (Buehler 1994); breaking tasks down makes estimates bigger, not necessarily accurate. |
| 7 | **Value of time:** off by default, work categories only, framed as "worth outsourcing?". | DeVoe & Pfeffer 2007. A precaution: the "spoils leisure" finding failed to replicate. |
| 8 | **Reminders:** at most 3 digests a day at times you pick, held during focus, quiet after the shutdown. | Fitz et al. 2019; Mark et al. 2008; Wendsche 2017. |
| 9 | **Focus:** one task per session, a goal at the start, a "next step" note at the end. 25/5 is a preset, not "optimal". | Rubinstein 2001; Leroy 2009; Fong 2015; no evidence favours 25 minutes. |
| 10 | **Breaks are recovery:** a breathing pacer (4 in, 6 out), nature first and photos as the fallback, longer breaks after deep work. | Albulescu 2022; Laborde 2022; Stevenson 2018; Lee 2015. |
| 11 | **Photos:** 20 free-licence Unsplash nature photos, 5 per time of day, loaded from Unsplash with the photographer's credit. | Berman 2008 (nature pictures); you chose photos over illustrations. |
| 12 | **Quotes:** science, philosophy and Indian wisdom from checked sources (public-domain translations where possible), plus your own. They rotate daily and match the page. | Your choice; misattributed quotes are excluded. |
| 13 | **Feature defaults:** the Balanced preset (all on except Value of time and WOOP; renamed **Recommended** on 2026-11-24). Your own install uses **Everything**. | Defaults shape use (Johnson & Goldstein 2003); you asked for every feature. |
| 14 | **The Science page shows grades and failed replications** next to the originals. | Honesty; several popular claims didn't hold up (Zeigarnik, three good things, 21 days, ego depletion). |
| 15 | **Glass themes on a clean, minimal layout.** Midnight (black glass) is the default, and themes switch from the sidebar, the ⌘K palette or Settings. Glass panels keep 4.5:1 text contrast, and *reduce transparency* makes them solid. | Your direction (2026-11-22). Aesthetics shape perceived usability (Tractinsky 2000); contrast and motion follow WCAG 2.2. |
| 16 | **In ⌘K, matching commands win over capture.** Typing a command's name runs it; anything else becomes a task. | Found in testing: the capture row won Enter even when you typed a theme name. |

## Quotes left out

67 quotes made the library: 20 science, 23 philosophy and 24 Indian (including 4 Tirukkural couplets from G. U. Pope's 1886 translation). Each was matched word for word against its source text. These popular lines were rejected:

- "We are what we repeatedly do…" is Will Durant summarising Aristotle (1926), not Aristotle. It is kept, credited to Durant.
- "It is not that we have a short time to live, but that we waste a lot of it": a modern translation's wording. Stewart's 1889 Seneca is used instead.
- "Waste no more time arguing what a good man should be. Be one.": modern wording. George Long's Meditations X.16 is used instead.
- "A journey of a thousand miles…": Legge's translation reads "a thousand li… commenced with a single step", and that version is used.
- "Arise, awake, and stop not till the goal is reached": Vivekananda quoting the Katha Upanishad.
- "The golden rule for saving time… minutes": this is Francis Darwin, not Charles.
- "Culture eats strategy for breakfast": Wikiquote lists it as misattributed to Drucker.
- Two Drucker lines from *The Effective Executive* and Tagore's "The butterfly counts not months…" are probably genuine, but no source text could be checked, so they're held back until one can.

## Prototype

The clean, minimal direction is mocked up across seven screens: Today on desktop and phone, the focus break, Time log, Habits, the Tasks matrix and Settings › Features. Design canvas: https://claude.ai/artifact/H9yo4Z72XDzxDL1aDykioo (private to you). The photo areas are labelled placeholders, because the photos load live from Unsplash in the real app.
