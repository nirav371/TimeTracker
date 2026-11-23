# TimeTracker research library

This is the evidence behind TimeTracker's features and design. Every feature that claims a psychological effect points to an entry here, and the app's "Why this works" notes and Science page are generated from the same data in [`src/content/science.ts`](../../src/content/science.ts).

## Contents

| File | What it covers |
|---|---|
| [01-time-management-science.md](01-time-management-science.md) | Planning, priorities, goals, procrastination, habits, motivation, attention, energy and breaks, nature, self-tracking, reflection, the value of time, reminders, and myths we won't build on |
| [02-ux-and-visual-design.md](02-ux-and-visual-design.md) | UX laws and perception research, the clean and minimal design rules, navigation structure, and a benchmark of 11 apps |
| [03-feature-catalogue.md](03-feature-catalogue.md) | Every feature: what it does, its research basis, whether it starts on, and which subplan builds it |
| [04-fabulous-study.md](04-fabulous-study.md) | A study of the Fabulous habit app: how it works, what users praise and dislike, which of its ideas the evidence supports, and where they would fit in our roadmap |
| [decisions.md](decisions.md) | Decisions taken after the research |

Content files used by the app:
- [`src/content/science.ts`](../../src/content/science.ts): research entries
- [`src/content/quotes.ts`](../../src/content/quotes.ts): checked quotes
- [`src/content/photos.ts`](../../src/content/photos.ts): Unsplash nature photos with credits
- [`src/content/features.ts`](../../src/content/features.ts): the feature catalogue

## Method

1. **Find** each source with web search. Peer-reviewed papers come first, and meta-analyses before single studies.
2. **Verify** the metadata (authors, year, title, journal) against the Crossref database, and confirm each DOI resolves at doi.org. Sources without a DOI (books, standards, practitioner articles) link to the most stable official page.
3. **State findings faithfully.** Each finding is written from the paper's abstract or the publisher's page. A number appears only if it was read in the source.
4. **Grade** the strength of evidence:

   | Grade | Meaning |
   |---|---|
   | **A** | Meta-analysis, or replicated by several independent groups |
   | **B** | Solid peer-reviewed study or studies, not yet meta-analysed |
   | **C** | Single or small study, contested, failed replication, or practitioner observation |

5. **Translate** each finding into a concrete rule for the app ("app implication"). Grade C findings may shape small design choices, but never a headline claim.
6. **Quotes** are checked against the source text itself: public-domain books on Project Gutenberg or Wikisource, and modern authors through Wikiquote's sourced sections or Quote Investigator. Misattributed quotes are excluded.
7. **Photos** are free-licence Unsplash images only (Unsplash+ excluded). Each URL is checked to return an image, and every photo is shown with its photographer's credit.

## Re-checking

`src/content/content.test.ts` checks the structure of the content: unique ids, a URL on every research entry, valid grades, a source on every quote, and credit plus alt text on every photo.

Links rot, so re-run the link check when updating the library:

```bash
node scripts/check-content-links.mjs
```
