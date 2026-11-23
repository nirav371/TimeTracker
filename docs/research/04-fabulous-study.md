# Study: the Fabulous app

Researched 2026-11-23. Fabulous (by TheFabulous, started in Duke's Center for Advanced Hindsight) is the best-known habit-and-routine coach on phones. We studied it to learn from how it works and from what its users dislike. We borrow ideas only: never its name, wording, illustrations, sounds or program content.

**How much to trust it.** Fabulous's science page credits Duke and Dan Ariely but names no principles or papers. There is **no independent study of the app**. Its user counts disagree from page to page (20M to 37M), and "96% made a positive change" is self-reported. So the app is a source of *design* ideas. The *evidence* for each idea comes from our own library, graded as usual ([README](README.md)).

## How it works

| Part | What it does | Principle |
|---|---|---|
| **Journeys** | Multi-week programs delivered as short letters. Each letter ends with one setup action and one habit goal ("3 times this week"). The first habit is tiny (water on waking); the next unlocks when you mark progress. One journey at a time. | Start tiny, add gradually |
| **Rituals** | Morning, afternoon and evening routines: an ordered list of habits with **one alarm per routine**, not per habit. Days off don't break the streak. | Habit stacking: the routine is the cue |
| **The player** | Full screen, one habit at a time, each with a countdown, its own sound and voice guidance; auto-advances. | A timed cue that reserves attention |
| **One-time actions** | Setup tasks tied to a letter: put the water bottle by the bed, write your plan down. | Make the habit easier; change the surroundings, not your willpower |
| **Celebrations, streaks** | An animation on completion. Streak days come in tiers (1, 2 or 3 routines done), with freezes you earn back. | Immediate reward; forgiving streaks |
| **Today** | "Plan for today" on top, then routine cards by time of day. Cards can be dismissed and sections hidden (this was fixed and rigid before complaints). | Time of day as context |
| **Onboarding** | A quiz, a personal plan, a pledge "signed" with a fingerprint, then a paywall, then a request for notifications. | Commitment |

## What people praise

- It feels like a story with you in it, told by a warm, encouraging guide.
- The first steps are so small they feel doable; people with ADHD mention this specifically.
- The player: each habit has its own sound and a timer, and the next one starts by itself.
- Lessons explain *why* a habit matters before asking for it.
- It's polished: a Material Design Award (2016) and an Apple Editors' Choice.

## What people dislike (our list of things not to do)

- **A paywall before any value**, auto-renewing trials, confusing prices.
- **Too many notifications**, promotional ones mixed in, and an opt-in worded to pressure you.
- **Letters too long**, a busy home screen that's hard to find your way around.
- **A rigid pace:** one journey or challenge at a time, starting another resets progress, only daily habits.
- **Techniques piled on without reason:** when-then plans for trivial habits, and a pledge made to an app.
- Pop-ups advertising their other apps.

## Does the science hold up?

| Idea | Verdict | Our source |
|---|---|---|
| Habits form through repetition in a stable context; one missed day doesn't matter | **Yes** | `lally-2010-habit-formation`, `gardner-2012-making-health-habitual`, `wood-runger-2016-psychology-of-habit` |
| Anchor a new habit to an existing one | **Yes** | `judah-2013-anchoring` |
| When-then plans | **Yes**, strongest effect (d ≈ 0.65), but only worth asking for where there is a real obstacle | `gollwitzer-sheeran-2006-ii-meta` |
| Start tiny | Plausible, practitioner-level (Fogg's *Tiny Habits*, 2019). Grade C until a study is added | to verify |
| Immediate rewards keep people going | Promising: Woolley & Fishbach 2017 (*Personality and Social Psychology Bulletin*). Keep rewards informational, not controlling | to verify; `deci-1999-rewards-meta` |
| Pledges and pre-commitment | **Don't cite.** Ariely & Wertenbroch 2002 was retracted on 2 Sept 2026 after a failed replication and evidence of data tampering ([Retraction Watch](https://retractionwatch.com/2026/09/03/procrastination-study-duke-dan-ariely-psychological-science-data-colada-tampering-retraction/)). Ariely's 2012 PNAS paper was retracted in 2021. | none |
| "People with notifications on are 3× likelier to reach goals" | Unverified company claim. We rely on batching instead | `fitz-2019-batching` |

`fitz-2019-batching` is co-authored by Ariely. No problem with it is known, but recheck it whenever the library is reviewed.

## Ideas to adapt, and where they would go

| Idea | Our version | Fits |
|---|---|---|
| The player | **Play a routine**: full screen, one step at a time, a countdown from each step's existing `duration_min`, a soft chime, auto-advance, with Skip and Pause. It keeps the screen awake on the phone and checks off linked habits. Built on the focus timer. | New small subplan, or join 9 (Focus & rest) |
| Journeys | **Paths**: short programs written in our own words. Each step is a lesson of at most ~150 words, citing a study from our library, plus one setup action (it lands in the Inbox) and one small habit goal. The next step opens when you meet the goal. Unlike Fabulous, you can skip ahead, pause, or run two at once. | New subplan before 11 (AI) |
| Tiny first step | When you add a habit, offer a smaller version ("2 minutes", "1 page"). Grow it later from the strength meter. | 7 (Habit science) |
| Forgiving streaks | Already planned: never-miss-twice and a strength curve. Add: rest days never count against you (habits already have active days). | 7 |
| Celebration | A brief, quiet moment when a routine or a Top 3 is finished. It follows reduced motion and can be switched off. | 7 |
| One reminder per routine | One cue for the whole routine, a daily notification budget, a neutral opt-in. | 10 (Real reminders) |
| Today by time of day | The current routine's card comes forward in its part of the day (morning, afternoon, evening), with a Play button. | With the player |

We won't copy:
- the paywall
- streak pressure
- a pledge made to the app
- long letters
- one-at-a-time pacing
- notifications that nag

## Sources

Fabulous's own pages:
- [How Fabulous works](https://help.thefabulous.co/en/support/solutions/articles/101000427430-how-does-fabulous-work-)
- [Journeys](https://help.thefabulous.co/en/support/solutions/articles/101000427409-what-is-a-journey-)
- [The player ("immersive mode")](https://help.thefabulous.co/en/support/solutions/articles/101000427096-what-is-the-fabulous-moment-or-immersive-mode-)
- [Streaks](https://help.thefabulous.co/en/support/solutions/articles/101000561636-what-is-the-streak-feature-how-does-it-work-)
- [Alarms per routine](https://help.thefabulous.co/en/support/solutions/articles/101000427098-can-i-set-up-alarms-for-specific-habits-)
- [Customising routines](https://help.thefabulous.co/en/support/solutions/articles/101000431981-how-to-customize-my-routines-)
- [Organising the home page](https://help.thefabulous.co/en/support/solutions/articles/101000432070-how-to-organize-my-homepage-)
- [Science page](https://www.thefabulous.co/science-behind-fabulous/)

Design and critique:
- Google Design, [the redesign story](https://design.google/library/engagement-is-fabulous-health-app)
- Hreha, [onboarding critique](https://www.thebehavioralscientist.com/articles/fabulous-app-product-critique-onboarding) (2023)
- Pratt IxD, [design critique](https://ixd.prattsi.org/2018/09/design-critique-fabulous-motivate-me-ios-app/)

Reviews:
- [Healthline](https://www.healthline.com/healthy/fabulous-app-review)
- [Choosing Therapy](https://www.choosingtherapy.com/fabulous-app-review/)
- [Bustle](https://www.bustle.com/wellness/fabulous-app-good-habits-review-features-price)
- Two reviews written by competitors, read with that in mind: [Headway](https://makeheadway.com/blog/fabulous-app-review/) and [Nibble](https://nibble-app.com/blog/fabulous-app-review)
