# Handover: content and SEO, version 3

Branch `content-seo`, 29 December 2026. **Nothing was pushed, merged into `main` or deployed.**

## Read this first

1. **The course is written: 40 lessons in 8 levels, in English and Hinglish, each with a video script.** Lessons 1 to 32 are free and on this branch. Lessons 33 to 40 are PRO and are **not** on this branch.
2. **Never push or merge the branch `content-pro`.** It holds the full PRO lessons, and the repo is public. A plain `git push` from that branch now fails on purpose. `git push --all` could still send it, so never use that. It exists only on this Mac, so **make a private backup.**
3. **No pattern clearly beat chance** in our test of 45 patterns, and no exit plan turned them into winners. Four exit plans on 9,694 test trades all lost a little after costs. The pages say so openly.
4. **All pages are drafts.** Google cannot index one until you change it to `reviewed`.
5. **Nothing about you was invented.** The public pages hold 85 `[OWNER: ...]` notes to fill in, about half in each language.

## What you must do

### Decide
- [ ] PRO: how people pay, how they cancel, and the refund rule. These three answers are gaps on the PRO page.
- [ ] May `content-seo` be pushed to the public repo?
- [ ] The web address. Until `NEXT_PUBLIC_SITE_URL` is set, search engines are blocked on purpose.
- [ ] Who pays for the site today (About page), and whether you hold coins you write about (Risk page, altcoin guide).
- [ ] Is this true: "Drafts are prepared with the help of AI tools. A page is published only after the owner has read it"? It is in the guide `how-we-test-patterns`.
- [ ] Binance's price data: Backend found that commercial use needs a licence. That also matters for publishing our study and the PRO facts.

### Record
40 lessons, two scripts each. Every lesson works without a video, so you can add them one at a time. Read a script aloud first and change anything you would not say. The times are estimates: nobody has timed them. Good first three: lesson 1, `leverage-and-liquidation`, `risk-and-position-size`.

### Write or photograph
Find every note with `grep -rn "\[OWNER" content/en`, then the same for `content/hinglish`. Mainly: your name, photo and story, real mistakes with rupee amounts, a journal photo, contact details. If something never happened, delete the note.

### Get checked by a professional
- [ ] **Lawyer:** the privacy page (it now covers the journal, account size and signal emails), the assistant text in `docs/privacy-assistant-draft.md` with its open questions, the terms (I did not write `/terms`), and whether giving signals and charging for PRO needs a licence or registration. I have not checked that last one.
- [ ] **Lawyer or ASCI:** the Hinglish risk line in `content/disclaimer.json`. It is our own translation.
- [ ] **CA:** the tax pages, and the lines saying that tax on crypto futures is not officially settled.
- [ ] **You:** confirm 1930 and 14416 with a call and 112 on its official page (do not test-call an emergency line), and open cybercrime.gov.in. We did not see the live screens.

### Read each page, then publish it
Order: safety, About, Risk, How to use, lessons 1 to 32, study guides, patterns, glossary. Read the Hinglish aloud: no second person has read it. Fill in the notes, set `updated`, set `status: "reviewed"`, run `node content/check.mjs`. It refuses reviewed pages that still have notes. Publish in batches.

## The product plan, line by line (content items)

| Item | Status | Notes |
|---|---|---|
| 20 existing lessons renumbered and relinked, same addresses | Done | |
| 12 new free lessons, both languages, with scripts | Done | Levels 1, 2, 3, 4 and 6 |
| 8 PRO lessons, both languages, with scripts | Done | On the local branch only. Backend still has to import them |
| Same parts in every lesson: hook, promise, idea, rupee example, a failure, a task, a 3-line summary, next lesson | Done | The checker tests the promise, summary, task and next lesson. The rest was written in and read, not tested |
| Animated chart | Partly done | Each lesson describes at least 3 animations. Frontend builds them |
| `trade-breakdowns` with real closed signals | Partly done | Uses a labelled example and real test trades. Swap in real signals when they exist |
| Level names and "after this you can" lines | Done | `content/course.json` |
| No quizzes, no "course makes you profitable" | Done | The checker blocks quizzes and common hype words |
| 14 homepage sections, PRO page, comparison table | Done | Features that are not ready are marked `whenReady` |
| Assistant words, both languages | Done | Greeting, suggested questions, refusals, limits, errors, distress replies, notice with 18+, journal question |
| Assistant privacy text | Partly done | A draft. It must go on the privacy page before visitors can use the assistant |
| Video, live session, private group | Kept off the page | Waiting for your yes |

## Checks that were run

| Check | Result |
|---|---|
| Content checker, this branch | 332 pages, 0 errors |
| Content checker, `content-pro` with all 40 lessons | 348 pages, 0 errors. The closest two pages share 9.4% of their wording |
| Study downloaded again and rerun from zero | All 259 files identical |
| Study tests | 16 of 16 pass |
| PRO facts recalculated from the saved data | Identical. Not downloaded a second time |
| Sums in the new lessons, redone by script | 69 checked, 0 wrong |
| Pages compile as MDX | 332 public and 16 PRO |
| Types, lint, and a build in a temporary copy | Pass |

## Not done or not proven

- **I have not looked at any lesson on the real site.** That needs Frontend's pages with this content.
- **The order book lesson rests on one half hour of data** for one coin, and says so. The Bitcoin part of that sample was thrown away because the feed did not reach deep enough.
- **Pages that would not load:** CME's open interest page (the CFTC definition was used instead) and the government press page about crypto provider registration (its numbers were left out).
- The switch for wild days and the "a tenth of the book" check are rules of thumb. They were not tested for profit, and the lessons say so.
- Google's Rich Results Test was not run: it needs a public page. No Indian search volumes: the steps are in `docs/seo-plan.md`.
- Paper trading has no search title yet. Its page is still being built.

## Where things are

`content/README.md`, `study/README.md` and `lib/seo/README.md` explain each folder. Requests to the other sessions: `docs/requests/content-seo.md`. Plans: `docs/seo-plan.md`, `docs/social-plan.md`.
