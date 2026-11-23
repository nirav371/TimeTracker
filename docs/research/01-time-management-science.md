# The science of time management, applied

This report gathers what research says about managing time, attention, habits and energy, and how each finding shapes TimeTracker. Every source was checked against Crossref and its DOI resolves. Full entries, with authors, journals and cautions, are in [`src/content/science.ts`](../../src/content/science.ts). Grades: **A** = meta-analysis or replicated, **B** = solid studies, **C** = single, small or contested ([details](README.md#method)).

## The headline

**Time management works, but mostly by making you feel in control and less stressed, not by multiplying your output.** A meta-analysis found moderate links with performance, achievement and wellbeing, and with less distress (Aeon et al. 2021, A). The mechanism is a sense of control over time (Macan 1994, B). A review of 32 studies found the benefits show up most reliably as control, satisfaction and lower stress (Claessens et al. 2007, B).

> **Design consequence:** TimeTracker promises calm and control. It measures how in control you felt, not only how much you did.

## 1. Planning and estimating

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| We underestimate our own tasks because we picture the plan and ignore past overruns. Linking estimates to past experience removed the bias. | Buehler, Griffin & Ross 1994 · [doi](https://doi.org/10.1037/0022-3514.67.3.366) | A | Estimate nudges: "similar tasks took you 1.3× longer". |
| Start from how similar cases turned out (the outside view), then adjust. | Kahneman & Tversky 1979 · [doi](https://doi.org/10.1017/CBO9780511809477.031) | C | Nudges start from your own history for that kind of task. |
| Listing a task's steps before estimating makes estimates longer and less optimistic. | Kruger & Evans 2004 · [doi](https://doi.org/10.1016/j.jesp.2003.11.001) | B | Big tasks get an optional "list the steps" prompt. |
| The parts of a task add up to more than people allot to the whole. | Forsyth & Burt 2008 · [doi](https://doi.org/10.3758/MC.36.4.791) | B | Shows the whole estimate next to the sum of its steps. |

**Caution:** breaking a task down makes estimates *bigger*, not necessarily *accurate*. Only checking against logged time calibrates them. That is why estimates and the time log are connected.

## 2. Priorities

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| People pick unimportant tasks over important, better-paying ones when the unimportant ones merely *look* urgent. | Zhu, Yang & Hsee 2018 · [doi](https://doi.org/10.1093/jcr/ucy008) | B | The matrix highlights *important, not urgent*. The app never invents urgency: no fake countdowns, no red badges on trivia. |
| "The urgent are not important, and the important are never urgent." Eisenhower was quoting a former college president. | Eisenhower 1954 · [transcript](https://www.presidency.ucsb.edu/documents/address-the-second-assembly-the-world-council-churches-evanston-illinois) | C | The matrix is presented as a rule of thumb. The 2×2 has not been tested. |
| Working memory holds about 3–5 chunks. | Cowan 2001 · [doi](https://doi.org/10.1017/S0140525X01003922) | A* | Top 3 for today; everything else waits in the inbox. *(\*Applying a memory limit to a priority list is an analogy, not a tested effect.)* |

## 3. Goals and plans

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| Specific, challenging goals beat "do your best". | Locke & Latham 2002 · [doi](https://doi.org/10.1037/0003-066X.57.9.705) | A | Category goals are specific (hours per week), with visible progress. |
| If–then plans ("When X, I will Y") make the situation trigger the action. Across 94 tests the effect was d = .65; across 642 tests, effects were larger with strict if–then wording and rehearsal. | Gollwitzer 1999 · [doi](https://doi.org/10.1037/0003-066X.54.7.493); Gollwitzer & Sheeran 2006 · [doi](https://doi.org/10.1016/S0065-2601(06)38002-1); Sheeran et al. 2025 · [doi](https://doi.org/10.1080/10463283.2024.2334563) | A | Every habit gets a "When…, I will…" cue, shown again each morning. |
| Mental contrasting: weigh the wish against the obstacle. Positive fantasy alone saps effort. WOOP (MCII) has a small-to-medium effect, larger when guided step by step. | Oettingen 2012 · [doi](https://doi.org/10.1080/10463283.2011.643698); Wang et al. 2021 · [doi](https://doi.org/10.3389/fpsyg.2021.565202) | B / A | The weekly WOOP is a guided flow. The obstacle step is required, and "let this goal go" is a valid outcome. |
| Effort rises as a goal gets close, and a *real* head start speeds people up. | Kivetz et al. 2006 · [doi](https://doi.org/10.1509/jmkr.43.1.39); Nunes & Drèze 2006 · [doi](https://doi.org/10.1086/500480) | B | Progress is shown against near milestones ("2 more this week"). Progress is never invented. |

## 4. Procrastination

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| The strongest predictors are an unpleasant task, a distant reward or deadline, low confidence, impulsiveness and low conscientiousness. | Steel 2007 · [doi](https://doi.org/10.1037/0033-2909.133.1.65) | A | A tiny first step for dreaded tasks, nearer sub-deadlines and a distraction-free focus mode. |
| Procrastination is short-term mood repair, paid for by your future self. | Sirois & Pychyl 2013 · [doi](https://doi.org/10.1111/spc3.12011) | B | A task postponed again gets a "two-minute start", not more nagging. |
| Forgiving yourself for procrastinating reduced procrastination next time. | Wohl et al. 2010 · [doi](https://doi.org/10.1016/j.paid.2010.01.029) | C | Missed tasks are described kindly and go straight to replanning. |

## 5. Habits

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| Automaticity grows along a levelling curve: **18–254 days** to plateau (median 66), and **missing one day did not matter.** | Lally et al. 2010 · [doi](https://doi.org/10.1002/ejsp.674) | B | Habit strength is a rising curve that one missed day never resets. The app says "often about two months, varies widely". |
| Habits are triggered by context (place, time, previous action), not by goals or willpower. | Wood & Neal 2007 · [doi](https://doi.org/10.1037/0033-295X.114.4.843); Wood & Rünger 2016 · [doi](https://doi.org/10.1146/annurev-psych-122414-033417) | B | Every habit needs a concrete cue. To break a habit, change its cue. |
| Anchoring a new habit *after* an existing routine built a stronger habit. | Judah et al. 2013 · [doi](https://doi.org/10.1111/j.2044-8287.2012.02086.x) | C | Setup suggests "After I [routine], I will [habit]". |
| Small action, same context, repeat. | Gardner, Lally & Wardle 2012 · [doi](https://doi.org/10.3399/bjgp12X659466) | B | New habits start small and daily. |

## 6. Motivation and feedback

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| Motivation thrives on autonomy, competence and relatedness. | Ryan & Deci 2000 · [doi](https://doi.org/10.1037/0003-066X.55.1.68) | B | You choose goals and features. The wording never commands or guilt-trips. |
| Tangible rewards for a task reduce later motivation; informative positive feedback increases it. | Deci, Koestner & Ryan 1999 · [doi](https://doi.org/10.1037/0033-2909.125.6.627); Lepper et al. 1973 · [doi](https://doi.org/10.1037/h0035519) | A | **No points or badges.** Feedback like "20 minutes more focus than last week" instead. |
| Self-compassion after failure increases motivation to improve. | Breines & Chen 2012 · [doi](https://doi.org/10.1177/0146167212445599) | B | Kind, normalising wording after a miss. No red warnings. |
| Intact streaks motivate. A broken one hurts less if it can be repaired or isn't blamed on you. | Silverman & Barasch 2023 · [doi](https://doi.org/10.1093/jcr/ucac029) | B | Streaks get a grace day. Strength is shown as "12 of the last 14 days" instead of a fragile counter. |

## 7. Attention and deep work

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| Switching tasks costs time, more for complex or unfamiliar tasks. | Rubinstein et al. 2001 · [doi](https://doi.org/10.1037/0096-1523.27.4.763) | B | One task per focus session, with its next step shown. |
| Unfinished tasks leave attention residue. A short "ready to resume" plan reduces it. | Leroy 2009 · [doi](https://doi.org/10.1016/j.obhdp.2009.04.002); Leroy & Glomb 2018 · [doi](https://doi.org/10.1287/orsc.2017.1184) | B | Sessions end, or pause, with a one-line "where I stopped / next step" note. |
| Interrupted people work faster but report more stress. | Mark et al. 2008 · [doi](https://doi.org/10.1145/1357054.1357072) | C | Reminders are held during focus and delivered at the break. (The "23 minutes to refocus" figure is *not* from this paper.) |
| Flow comes with a challenge–skill match, clear goals and a sense of control. | Fong et al. 2015 · [doi](https://doi.org/10.1080/17439760.2014.967799) | A | One concrete goal per block; you can mark a block "too easy" or "too hard". |
| Old training studies found little benefit beyond about **4 hours a day** of deliberate practice. | Ericsson et al. 1993 · [doi](https://doi.org/10.1037/0033-295X.100.3.363) | C | The deep-work meter defaults to about 4 h, built from 1–2 h blocks, as an adjustable rule of thumb. A direct replication found the practice effect much smaller than claimed (Macnamara & Maitra 2019). |

## 8. Energy, rhythm and breaks

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| Cognitive performance depends on testing at your own chronotype peak. | Schmidt et al. 2007 · [doi](https://doi.org/10.1080/02643290701754158); May, Hasher & Stoltzfus 1993 · [doi](https://doi.org/10.1111/j.1467-9280.1993.tb00573.x) | B | "Your best hours" are learned from *your* focus data, not assumed to be mornings. |
| Micro-breaks raise vigour (d = .36) and cut fatigue (d = .35), but barely change output. Longer breaks help more after demanding work. | Albulescu et al. 2022 · [doi](https://doi.org/10.1371/journal.pone.0272460) | A | Breaks are framed as recovery, not a productivity hack. Longer breaks follow deep-work blocks. |
| Fixed break schedules meant less fatigue and the same work done in less time. | Biwer et al. 2023 · [doi](https://doi.org/10.1111/bjep.12593) | C | Focus runs on a fixed schedule whose intervals you choose. |
| Slow breathing raises the "rest" component of heart-rate variability. | Laborde et al. 2022 · [doi](https://doi.org/10.1016/j.neubiorev.2022.104711) | A | The break screen has a breathing pacer: in for 4, out for 6, about 6 breaths a minute. |
| Recovery comes from detachment, relaxation, mastery and control. Switching off after work goes with less exhaustion and better sleep. | Sonnentag & Fritz 2007 · [doi](https://doi.org/10.1037/1076-8998.12.3.204); Wendsche & Lohmann-Haislah 2017 · [doi](https://doi.org/10.3389/fpsyg.2016.02072) | B / A | After the evening shutdown the app stays quiet until your next working day. |

## 9. Nature

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| Nature restores directed attention (attention restoration theory). | Kaplan 1995 · [doi](https://doi.org/10.1016/0272-4944(95)90001-2); Stevenson et al. 2018 · [doi](https://doi.org/10.1080/10937404.2018.1505571) | B / A | Break suggestions rank going outside first and photos second. |
| Even viewing nature **pictures** improved executive attention. A 40-second green view reduced attention errors. | Berman et al. 2008 · [doi](https://doi.org/10.1111/j.1467-9280.2008.02225.x); Lee et al. 2015 · [doi](https://doi.org/10.1016/j.jenvp.2015.04.003) | C | Nature photos appear on Today and the break screen, with a 40-second "look at the view" prompt. |
| 120+ minutes a week in nature is associated with better health and wellbeing. Time near water helps too. | White et al. 2019 · [doi](https://doi.org/10.1038/s41598-019-44097-3); Gascon et al. 2017 · [doi](https://doi.org/10.1016/j.ijheh.2017.08.004) | B | An optional "120 minutes outdoors" weekly habit. The photo set mixes green and water. |

## 10. Tracking where time goes

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| **Monitoring progress improves goal attainment (d = 0.40), more when it is recorded or reported.** | Harkin et al. 2016 · [doi](https://doi.org/10.1037/bul0000025) | A | The time log and dashboard *are* the intervention: logging takes seconds, and the weekly review compares progress with goals. |
| Remembered time use is rarely accurate. | Parry et al. 2021 · [doi](https://doi.org/10.1038/s41562-021-01117-5); Robinson et al. 2011 · [MLR](https://www.bls.gov/opub/mlr/2011/article/overestimated-workweek-revisited.htm) | A / C | Live timers first. Entries typed from memory are marked "reconstructed". |
| Reconstructing yesterday episode by episode matches real-time sampling. Questions about a specific week beat "usually". | Kahneman et al. 2004 · [doi](https://doi.org/10.1126/science.1103572); Frazis & Stewart 2014 · [doi](https://doi.org/10.21916/mlr.2014.21) | B / C | Gap filling walks through the day in order ("what were you doing 2–3:30?"). |
| Minds wander about 47% of the time, and wandering goes with lower happiness. | Killingsworth & Gilbert 2010 · [doi](https://doi.org/10.1126/science.1192439) | B | A one-tap "were you on task?" after each session; quality is tracked next to hours. |

## 11. Reflection and wellbeing

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| Making a specific plan for an unfinished goal stops it intruding on other work. | Masicampo & Baumeister 2011 · [doi](https://doi.org/10.1037/a0024192) | C | The evening shutdown gives every open task a when and where. |
| We reliably want to **resume** unfinished tasks. The famous memory effect for them (Zeigarnik) did **not** hold up. | Ghibellini & Meier 2025 · [doi](https://doi.org/10.1057/s41599-025-05000-w) | A | "Resume where you left off". The app never claims open tasks haunt your memory. |
| New weeks, months, birthdays and holidays prompt people to start goals. | Dai, Milkman & Riis 2014 · [doi](https://doi.org/10.1287/mnsc.2014.1901) | B | Fresh-start prompts on Mondays, the 1st and your birthday. |
| Peaks and endings shape memory of an experience about as much as its average. | Kahneman et al. 1993 · [doi](https://doi.org/10.1111/j.1467-9280.1993.tb00589.x); Alaybek et al. 2022 · [doi](https://doi.org/10.1016/j.obhdp.2022.104149) | B / A | The shutdown and weekly review end with your best win. |
| Gratitude exercises help a little: better than nothing, no better than other active exercises. "Three good things" did not beat placebo in replications. | Davis et al. 2016 · [doi](https://doi.org/10.1037/cou0000107); Emmons & McCullough 2003 · [doi](https://doi.org/10.1037/0022-3514.84.2.377); Seligman et al. 2005 · [doi](https://doi.org/10.1037/0003-066X.60.5.410) | A / B / C | Gratitude is an optional, light prompt, with modest claims and never framed as treatment. |
| Reflecting on what you learned can beat extra practice (preprint). Expressive writing helps slightly. | Di Stefano et al. 2014 · [doi](https://doi.org/10.2139/ssrn.2414478); Frattaroli 2006 · [doi](https://doi.org/10.1037/0033-2909.132.6.823) | C / A | The daily review is two short questions plus optional private notes. |

## 12. The value of time (hourly rate)

| Finding | Source | Grade |
|---|---|---|
| Hourly pay, or even working out an hourly wage, makes people more willing to trade time for money. | DeVoe & Pfeffer 2007 · [doi](https://doi.org/10.1016/j.obhdp.2006.05.003) | B |
| Pricing time reduced enjoyment of leisure... | DeVoe & House 2012 · [doi](https://doi.org/10.1016/j.jesp.2011.11.012) | C |
| ...but two preregistered replications **failed**. | Connors et al. 2016 · [doi](https://doi.org/10.1016/j.jesp.2015.08.005) | B |
| Valuing time over money goes with greater wellbeing, and spending money to buy time went with greater life satisfaction. | Whillans et al. 2016 · [doi](https://doi.org/10.1177/1948550615623842); Whillans et al. 2017 · [doi](https://doi.org/10.1073/pnas.1706541114) | B |

**Design rules for Value of time:**
- It is **off by default**, and you turn it on in Settings.
- It applies **only to work categories**. Rest, habits, family and breaks are never shown in money ("this break cost ₹X" never appears).
- Its main use is "worth delegating or automating?", in the spirit of buying back time.
- These rules are a **precaution** based on DeVoe & Pfeffer, not a claim of proven harm.

## 13. Reminders and notifications

| Finding | Source | Grade | In TimeTracker |
|---|---|---|---|
| Batching notifications three times a day improved attention, productivity and control and lowered stress. Turning them all off raised anxiety. | Fitz et al. 2019 · [doi](https://doi.org/10.1016/j.chb.2019.07.016) | B | Non-urgent reminders arrive in at most 3 digests a day, at times you pick. |
| Checking email three times a day lowered stress. | Kushlev & Dunn 2015 · [doi](https://doi.org/10.1016/j.chb.2014.11.005) | B | Reminders wait for your check-in windows. |
| External aids and distinctive cues help us remember to act later. | Einstein & McDaniel 1990 · [doi](https://doi.org/10.1037/0278-7393.16.4.717); Risko & Gilbert 2016 · [doi](https://doi.org/10.1016/j.tics.2016.07.002) | B | One-tap capture. Reminders can be tied to moments ("after my morning routine"), not only clock times. |

## Myths TimeTracker will not use

| Myth | What the evidence says |
|---|---|
| "21 days to form a habit" | It comes from a 1960 self-help book about adjusting to plastic surgery. Measured habit formation took 18–254 days (Lally et al. 2010). |
| "Willpower is a battery that runs out" | Multi-lab preregistered replications (23 labs, then 36) found no effect (Hagger et al. 2016 · [doi](https://doi.org/10.1177/1745691616652873)). |
| "10,000 hours makes an expert" | Practice explained 26% of performance differences in games, 18% in sports and under 1% in professions (Macnamara et al. 2014 · [doi](https://doi.org/10.1177/0956797614535810)). |
| "25 minutes is the optimal focus length" | No study favours 25/5; a controlled comparison found no advantage (Smits et al. 2025 · [doi](https://doi.org/10.3390/bs15070861)). |
| "Multitasking damages your brain" | The well-known finding mostly failed to replicate (Wiradhany & Nieuwenstein 2017 · [doi](https://doi.org/10.3758/s13414-017-1408-4)). Task-switching *costs* are real. |
| "Unfinished tasks stick in memory" (Zeigarnik) | Not supported by a 2025 meta-analysis. The urge to *resume* them is. |
| "Self-set deadlines beat procrastination" (Ariely & Wertenbroch 2002) | Retracted on 2 Sept 2026 after a failed replication and evidence of data tampering ([Retraction Watch](https://retractionwatch.com/2026/09/03/procrastination-study-duke-dan-ariely-psychological-science-data-colada-tampering-retraction/)). Don't cite it, or pledges built on it. |

## The design rules this adds up to

1. **Promise control, not superhuman output.** Track "how in control did I feel?" next to the hours.
2. **Connect estimates to the log.** Every estimate shows what similar tasks really took.
3. **Important beats urgent.** Show importance explicitly, and never manufacture urgency.
4. **Habits:** a cue for each habit, anchored after an existing routine, small and daily. Strength is a curve, and one missed day never resets it.
5. **Feedback, not points.** Visible, honest progress; no badges, coins or withering trees.
6. **Kindness after a miss.** Neutral or warm wording, a grace day for streaks, straight to replanning.
7. **One task per focus block**, with a goal at the start and a "next step" note at the end. Reminders wait for the break.
8. **Rest is recovery.** Longer breaks after deep work, a breathing pacer, nature first, photos as the fallback, and quiet after the shutdown.
9. **Log live, reconstruct gently.** Timers first; gaps filled in order and marked "reconstructed".
10. **End on a good note.** The shutdown and review finish with the best win, and give every open loop a when and where.
11. **Reminders: few and batched.** At most three digests a day, timed to your cues.
12. **Value of time** is off by default, work-only, and used for "worth outsourcing?".
13. **Honesty on the Science page.** A grade on every claim, failed replications shown next to the originals.
