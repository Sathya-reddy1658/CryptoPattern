# Handover: content and SEO, version 2

Branch `content-seo`, 29 December 2026. **Nothing was pushed, merged or deployed.** GitHub shows the repo as public, so pushing needs your yes.

## Read this first

1. **No pattern clearly beat chance.** We tested 45 patterns on Bitcoin and Ethereum, 4-hour candles, August 2017 to September 2026: 9,694 test trades. 30 of 45 lost money after costs. The site says so openly. Please be comfortable with that before launch.
2. **The popular RSI 30/70 rule did clearly worse than chance.** Order blocks, fair value gaps, sweeps and retests showed no clear difference. The lessons say this too.
3. **All 308 pages are drafts.** Google cannot index a page until you change it to `reviewed`.
4. **Nothing about you was invented.** There are 143 `[OWNER: ...]` or `[OWNER VIDEO: ...]` notes to fill in, about half in each language.

## What you must do

### Decide
- [ ] May the branch be pushed while the repo is public, or will you make it private first?
- [ ] The final name and web address. Until `NEXT_PUBLIC_SITE_URL` is set, search engines are blocked on purpose.
- [ ] PRO prices, and whether every feature listed in `copy/pro.json` is one you will really deliver.
- [ ] Who pays for the site today (About page).
- [ ] Do you hold coins you write about? Confirm the line on the Risk page and in the altcoin guide.
- [ ] Is this true: "Drafts are prepared with the help of AI tools. A page is published only after the owner has read it"? It is in the guide `how-we-test-patterns`.
- [ ] Will you publish the study data and code, and under which licence? Prices come from Binance's public data, so check its terms first.

### Record
20 episodes. Each has a script in English and Hinglish in `content/<locale>/scripts/`, with a hook, what to show on screen, and a last line that leads to the next episode. Read them aloud first and change anything you would not say. The times are estimates: nobody has timed them.

Start with `reading-candles`, `leverage-and-liquidation` and `risk-and-position-size`. Six scripts have a slot for a true story of yours. Cut the slot if it never happened.

### Write or photograph
Find every note with `grep -rn "\[OWNER" content/en`, then the same for `content/hinglish`.

- [ ] **About:** name, photo, your story, what four years taught you, certificates or "none", every official account, contact email.
- [ ] **Patterns:** 13 pages have a space for a real chart or trade. If you have none, delete the note. Do not make one up.
- [ ] **Guides and lessons:** real mistakes with rupee amounts, a journal photo, a signal you followed.
- [ ] **Privacy:** contact, companies used, regions, backup days.

### Get checked by a professional
- [ ] **Lawyer, privacy page** (`pages/privacy`). It is a draft written from the backend's `docs/data-map.md`.
- [ ] **Lawyer, terms.** I did not write `/terms`.
- [ ] **Lawyer:** whether giving signals and charging for PRO needs any licence or registration. I have not checked this.
- [ ] **Lawyer or ASCI:** the Hinglish risk line in `content/disclaimer.json`. It is our own translation. The English is the exact official text.
- [ ] **CA, tax pages** (`guides/crypto-tax-india`, `glossary/tds-on-crypto`, tax lines in Risk and FAQ, both languages). Ask about: sections 194 and 393 of the Income-tax Act 2025, surcharge, whether Circulars 13 and 14 of 2022 still apply, futures, airdrops, and TDS on foreign platforms. The government tax site blocked our tools, so the wording came from a reprint.
- [ ] **You:** call 1930 and open cybercrime.gov.in to confirm the steps in `safety/what-to-do-if-cheated`. We did not see the live screens.
- [ ] **You:** the exchange guide links to a news story about WazirX, and the tax guide to an article by CoinSwitch. Neither is a referral. Decide if you want to keep them.

### Read each page, then publish it
Order: safety, About, Risk, How to use, lessons, study guides, patterns, glossary. Read the Hinglish aloud: no second person has read it, and some jokes are bold. Then replace the notes, set `updated`, set `status: "reviewed"` and run `node content/check.mjs`. It refuses reviewed pages that still have notes.

You do not need all 308 at once. Publish in batches.

## The prompt, line by line

| Item | Status | Notes |
|---|---|---|
| 45 patterns, both languages | Done | Look, meaning, use, entry, stop, target, a real failed trade, mistakes, questions, links |
| Exact candle data for each pattern | Done | `content/shapes/`, one file each. Our own detector recognises all 45 |
| 65 glossary terms with a chart idea and links | Done | Merges are listed below |
| 15 guides | Done | 16 guides, plus the 3 scam pages |
| "Zero to Pro" course | Done | 20 lessons with notes, scripts and animation moments |
| Homepage and page copy, three headlines | Done | `content/<locale>/copy/`. You chose C: "Read the chart. Run the trade." |
| How to use, PRO, results method, FAQ, about, risk | Partly done | Written. Your story, PRO prices and contacts are for you to fill in |
| Remove all quizzes | Done | The checker now fails if one comes back |
| Hooks, and varied openings | Done | The checker blocks dull and repeated openings. Whether they hook people, only visitors can show |
| New addresses and redirects | Partly done | Tested in a temporary copy. Frontend must add `lib/seo/redirects.ts` to `next.config.ts` |
| Titles, descriptions, sitemap, structured data, internal links | Partly done | Built and tested in a temporary copy. Frontend must use them on the real pages |
| No two pages alike | Done | The closest two share 9.4% of their wording |
| Checker on every page | Done | 308 pages, 0 errors |
| Every fact with a number | Partly done | Study numbers, prices and sums were traced to data. Tax details need the CA |
| This file | Done | |

### Differences from the prompt
- The Method page became the guide `how-we-test-patterns`. Corrections became a section of About.
- The privacy page was added because the backend asked for it.

### Glossary terms merged into stronger pages

| Merged | Now in |
|---|---|
| Candle, open, high, low, close | `candlestick` |
| Body, wick | `candle-body-and-wick` |
| Uptrend, downtrend | `uptrend-and-downtrend` |
| Swing high, swing low | `swing-high-and-swing-low` |
| Higher high, higher low | `higher-high-and-higher-low` |
| Lower high, lower low | `lower-high-and-lower-low` |
| Equal highs, equal lows | `equal-highs-and-lows` |
| Long, short | `long-and-short` |
| Bull market, bear market | `bull-and-bear-market` |
| Overbought, oversold | `overbought-and-oversold` |
| Support zone, resistance zone | `support-level`, `resistance-level` |
| Average volume | `volume` |
| Hammer, doji, engulfing, marubozu, shooting star | Their pattern pages |
| A to Z page | The glossary list at `/academy/glossary` |

## Checks that were run

| Check | Result |
|---|---|
| Study downloaded again and rerun from zero | All 258 files identical |
| Study tests, including "no future candles" | 16 of 16 pass |
| Second implementation in Python: 5 patterns, 1 setup | Same numbers. The others were not double-coded |
| Content checker | 308 pages, 0 errors |
| Prices and percentages outside the checker's reach | Compared with the data by script, the rest read by hand |
| Pages compile as MDX | 308 of 308 |
| Types and lint; build in a temporary copy | Pass |
| Redirects | 9 tried on a running copy, all correct |
| Sitemap, robots, metadata, structured data | Read in real build output |
| Search for hype and forbidden words | Hits read one by one, no rule broken |

**Found and fixed on the way:** 27 study figures were rounded twice and were 0.1 or 0.01 points off (hammer said 46.0% failed, the true figure is 45.9%). The study now keeps more decimals. No result or verdict changed.

## Not done or not proven

- **No page has been seen on the real site.** That needs the frontend and content branches together.
- **Google's Rich Results Test was not run.** It needs a public page.
- **No link-preview pictures.** Requested from the frontend.
- **No Indian search volumes.** Steps for Google Keyword Planner are in `docs/seo-plan.md`.
- Several patterns have too few cases to judge. Their pages say so.
- `hi-Latn` is a valid language code, but Google does not say how it treats it.

## Where things are

`content/README.md`, `study/README.md` and `lib/seo/README.md` explain each folder. Requests to the other sessions: `docs/requests/content-seo.md`. Plans: `docs/seo-plan.md`, `docs/social-plan.md`.
