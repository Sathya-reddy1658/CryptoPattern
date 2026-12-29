# Handover: content and SEO

Branch `content-seo`, 29 December 2026. **Nothing was pushed, merged or deployed.** GitHub shows the repo as public, so pushing needs your yes.

## Read this first

1. **No pattern clearly beat chance.** We tested 15 patterns on Bitcoin and Ethereum, 4,097 test trades, August 2017 to September 2026. 11 of 15 lost money after costs. The site says so plainly. Please be comfortable with that before launch.
2. **All 106 pages are drafts.** Google cannot index a page until you change it to `reviewed`.
3. **I did not invent anything about you.** There are 98 `[OWNER: ...]` notes to fill in, 49 per language.

## What you must do before launch

### Decide
- [ ] May the branch be pushed while the repo is public, or will you make it private first?
- [ ] The final name and web address. Until `NEXT_PUBLIC_SITE_URL` is set, search engines are blocked on purpose.
- [ ] Who pays for the site today (About page).
- [ ] A contact email, a reply time you can keep, and the full list of official accounts.
- [ ] Is this true: "Drafts are prepared with the help of AI tools. A page is published only after the owner has read it"? It is on the Method page.
- [ ] Will you publish the study data and code? Under which licence? The prices come from Binance's public data, so check its terms first.

### Write or photograph
Find all of them with `grep -rn "\[OWNER" content/en`, then the same for `content/hinglish`.

- [ ] **About:** name, photo, your story, what four years taught you, certificates or "none".
- [ ] **Study article:** how you felt about the results.
- [ ] **15 pattern pages:** one real chart or trade each. If you have none for a pattern, delete the note. Do not make one up.
- [ ] **Lessons:** first timeframe, plan photo, liquidation story, worst emotional trade.
- [ ] **Guides:** two real mistakes with rupee amounts, a signal you followed, a journal photo, your first deposit checks.

### Record
Ten lesson videos, 4 to 8 minutes. The brief for each is at the top of the lesson page. Start with `reading-candles`, `leverage-and-liquidation` and `risk-and-position-size`. Outlines and 30 Reel ideas are in `docs/social-plan.md`.

### Get checked by a professional
- [ ] **CA, tax pages** (`guides/crypto-tax-india`, `glossary/tds-on-crypto`, both languages). Ask about: section numbers 194 and 393 of the Income-tax Act 2025, surcharge, whether Circulars 13 and 14 of 2022 still apply, futures, airdrops, and TDS on foreign platforms. The government tax site blocked our tools, so the wording came from a reprint.
- [ ] **Lawyer or ASCI:** the Hinglish risk line in `content/disclaimer.json`. It is our own translation. The English is the exact official text.
- [ ] **You:** call 1930 and open cybercrime.gov.in to confirm the steps in `safety/what-to-do-if-cheated`. We did not see the live screens, and could not confirm 1930 runs 24 hours.
- [ ] **You:** the exchange guide links to a news story about WazirX, and the tax guide links to an article by CoinSwitch. Neither is a referral. Decide if you want to keep them.

### Read each page
Order: safety, About, Method, study article, lessons, patterns, the rest. Read the Hinglish aloud. Change anything you would not say. Then replace the notes, set `updated`, set `status: "reviewed"` and run `node content/check.mjs`. It refuses reviewed pages that still contain notes.

### Google Keyword Planner
The list and steps are in `docs/seo-plan.md`. We have no Indian search volumes.

## What was built

| Item | Where |
|---|---|
| Pattern study: rules, code, results, examples, every trade | `study/` |
| 53 English and 53 Hinglish pages | `content/en`, `content/hinglish` |
| 10 lesson quizzes and "Kaunsa trader hai tu?" per language | `content/<locale>/quizzes/` |
| Content checker | `content/check.mjs` |
| Titles, language links, structured data, related links | `lib/seo/` |
| Sitemap and robots | `app/sitemap.ts`, `app/robots.ts` |
| Plans and link map | `docs/seo-plan.md`, `docs/social-plan.md`, `docs/internal-links.md` |
| Requests to frontend and backend | `docs/requests/content-seo.md` |

## Checks that were run

| Check | Result |
|---|---|
| Study downloaded again and rerun from zero | All 77 files identical |
| Study tests, including "no future candles" | 12 of 12 pass |
| Second implementation in Python, 3 patterns | Same numbers. The other 12 patterns were not double-coded |
| Content checker, all 106 pages | 0 errors |
| Search for forbidden words, pages and plans | Hits read one by one, no rule broken |
| Pages compile as MDX | 106 of 106 |
| Next.js build, types, lint | Pass |
| Metadata, sitemap, robots, structured data | Looked at in real build output, in a temporary copy |

## Not done or not proven

- **No page has been seen on the real site.** The frontend routes do not exist on this branch. The sitemap always lists `/` and `/hinglish`, so both must exist before launch.
- **Google's Rich Results Test was not run.** It needs a public page. Do this after launch.
- **No link-preview images.** Requested from the frontend.
- **Hinglish was not read by a second person.** Your read-aloud is the real test.
- **Video data** is ready but unused until videos exist.
- `hi-Latn` as a language code is valid, but Google does not say how it treats it.
- Competitor notes in the SEO plan come from a few searches with a US-based tool.

## Limits of the study

Two coins, one price source, one set of rules per pattern. Costs of 0.30% are an assumption. Tax, TDS and funding are left out. Head and shoulders (20 cases) and three white soldiers (29) are too few to judge. "No clear difference" does not mean proven useless.
