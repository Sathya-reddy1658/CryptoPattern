# SEO plan

Written 29 December 2026. Judgements are marked as judgements. Nothing here is a promise of rankings.

## The honest version

- **Ranking first for "learn trading" or "trading kaise sikhe" is not realistic in the first 1 to 2 years.** The sites there are old and heavily linked, and many of those searchers want shares, which we do not teach.
- In one large study, only 1.74% of new pages reached Google's top 10 within a year, or 6.11% in a cleaner sample ([Ahrefs](https://ahrefs.com/blog/how-long-does-it-take-to-rank/); the article does not name a country for these).
- **Narrower Hinglish, evidence and safety searches are plausible in 6 to 12 months.** That is a judgement, not a forecast.
- Until then, most visitors will come from Instagram and YouTube.
- We have **no search volumes for India and no Indian ranking data**. Every phrase below is a guess until the owner checks it.

## Where we stand (updated 30 December 2026)

| Topic | State |
|---|---|
| One main search phrase per page, in both languages | Done for 176 pages: `docs/search-map.md`. Phrases are not backed by search numbers yet |
| Search titles | 43 English and 41 Hinglish pages whose headline is a hook ("Five altcoins, one bet") now give search engines a title that says what the page is about. The headline on the page and in link previews stays |
| Guard for redesigns | `npm run seo:guard -- <branch>` compares any branch with a baseline and lists what each page lost |
| Technical check | `npm run seo:check` |
| Reviewed lessons | None. All stay out of Google until the owner has read them |

### After the redesign (checked on 30 December 2026 at frontend-v2 21e416b)

No address, lesson text or menu link was lost. No PRO lesson and no hidden number of a locked signal is in a public page.

| Page | Readable words before | now | Weight before | now |
|---|---|---|---|---|
| Homepage | 1,541 | 1,163 | 122 KB | 109 KB |
| Signals | 43 | 347 | 50 KB | 72 KB |
| Results | 209 | 370 | 52 KB | 69 KB |
| Tools | 277 | 657 | 52 KB | 60 KB |
| PRO | 1,144 | 1,788 | 62 KB | 79 KB |
| Academy, main page | 522 | 1,005 | 61 KB | 72 KB |
| Lesson 1 | 888 | 1,362 | 60 KB | 95 KB |
| Pattern gallery | 349 | 2,276 | 97 KB | 71 KB |
| Paper trading | 6 | 76 | 54 KB | 58 KB |

Weight is the compressed page without pictures and scripts. "Before" is frontend-v2 f24e1d6.

All 794 tests pass in one run. The homepage is shorter because the owner took out four sections.

Still open, none of it blocks a launch:

1. Results: the finished trades themselves are only visible with JavaScript.
2. Homepage: its text no longer links to Results. The menu still does.
3. Lesson 1 as a story is a sample: 95 KB, and its main heading is 973 px down on a phone. Bring the layout to about 80 KB before other lessons get it.
4. Almost every page loads about 45 to 65 KB more JavaScript than before the redesign.

### Waiting for the owner

1. The Keyword Planner file (steps below). It replaces our guesses.
2. Reading and approving the first pages. About 25 per language is enough to launch.
3. Name, address and contact in `config/owner.ts`, and a lawyer's yes to privacy, terms and contact.
4. Should there be a guide "Is crypto trading legal in India"? It is the only gap with reported demand. It needs a lawyer.
5. A CA's name on the tax pages.

### The first 30 days after launch

| When | What | Who |
|---|---|---|
| Day 1 | Run `npm run seo:check -- --as-is`. Open the site on a phone. Send one link in WhatsApp and look at the preview | Owner with Claude |
| Day 1 | Add the site to Google Search Console and Bing Webmaster Tools, send in the sitemap. Needs the owner's accounts | Owner |
| Day 1 | Test one lesson, one pattern and the homepage in Google's Rich Results Test | Owner |
| Day 2 | Use "Request indexing" for ten pages: homepage, academy, the study, how to use, fake signal groups, liquidation, fair value gaps, hanging man, paper trading, tools | Owner |
| Days 3 to 7 | Check that those ten are indexed. If a page says "Crawled, not indexed", make the page better before adding new ones | Owner with Claude |
| Every week | Note which searches show us, and which page appears. Compare with `search-map.md`. Two pages for one search: make one clearer | Claude, from an export |
| Every week | Publish two Reels and one video, each leading to one page | Owner |
| Day 14 | Look at the loading speed report of real visitors, if there is enough data | Owner with Claude |
| Day 21 | Wave 2, only if wave 1 is being indexed | Owner approves pages |
| Day 30 | Pages shown often but rarely opened: improve title and description. Pages never shown: leave them for now, 30 days is too short | Claude |

**Do not** judge the site by its rankings after 30 days. What counts then: are the pages indexed, and do the right pages appear for the right searches?

## What we launch with

Per language: 45 patterns, 65 glossary terms, 32 free course lessons, 16 guides, 3 scam-safety pages, and How to use, About, FAQ and Risk. That is 166 pages in English and 166 in Hinglish. All are `draft` until the owner reviews them, and drafts are hidden from Google.

**What rivals usually lack:** our own nine-year test for every pattern, a real failed example with dates, rupee sums, and Hinglish written fresh.

**About the number of pages.** 306 pages on a new site is a lot. Google warns against many pages made mainly to rank. So publish in waves, best pages first, and only after a person has read each one. The waves are in the 90-day plan.

## Target searches, by how winnable they look

"What we saw" comes from a few searches with a US-based tool on 29 December 2026. It shows who publishes, not who ranks in India. "Judgement" means we did not search it.

### Group A: try to win first

| Search to test | Page | What we saw or why |
|---|---|---|
| crypto futures me liquidation kya hota hai | academy/leverage-and-liquidation (Hinglish) | English results only, mostly global exchanges |
| hammer aur hanging man me kya fark hai | academy/patterns/hanging-man (Hinglish) | Many Indian brokers in English, no Hinglish page seen |
| telegram crypto signal group asli ya nakli | academy/guides/fake-signal-groups (Hinglish) | Security blogs and news, mostly English |
| do candlestick patterns work on bitcoin | academy/guides/we-tested-45-patterns | Few careful tests, many unsourced claims |
| three black crows / harami / tweezer failure rate crypto | each pattern page | Pages quote rates without a method |
| order block kya hota hai | academy/order-blocks (Hinglish) | Judgement |
| fair value gap kitni baar fill hota hai | academy/fair-value-gaps | Judgement. We have our own count |
| rsi 30 par buy karna chahiye | academy/indicators | Judgement. We have our own test |
| crypto signal kaise use kare | how-to-use (Hinglish) | Judgement |
| liquidation price kaise nikale | academy/glossary/liquidation (Hinglish) | Judgement |

### Group B: possible later, with links or video

| Search to test | Page | Why it is harder |
|---|---|---|
| bull flag success rate | academy/patterns/bull-flag | Some data sites already compete |
| hammer vs hanging man | academy/patterns/hanging-man | Nearly every large Indian broker has a page |
| crypto tds 1 percent refund | academy/glossary/tds-on-crypto | Tax sites, and it needs a CA's name for trust |
| crypto app fake or real check | academy/guides/check-a-crypto-app | News sites are strong here |
| crypto scam complaint 1930 | academy/guides/what-to-do-if-cheated | Government sites should and will rank first |
| best crypto signals india | signals, results | Crowded and full of paid lists. Needs a long public record first |
| crypto trading course free | academy | Big platforms and video courses compete |
| best timeframe for crypto beginners | academy/timeframes | Many general pages |

### Group C: tools (built by the frontend)

Position size and liquidation calculators in rupees. **Correction to our earlier research:** it found no rupee liquidation calculator. Our new search found several, from Finowings, Mudrex, CoinSwitch, CoinDCX and OneTradeJournal. So a calculator alone will not stand out. Ours needs something theirs lack: Hinglish, costs included, and "how often did this move happen in one day" from `study/lesson-facts.json`.

### Group D: do not chase in year one

learn trading, trading kaise sikhe, crypto trading, crypto signals, free crypto signals, candlestick patterns, technical analysis, bitcoin price, best crypto exchange, crypto tax calculator.

## For the owner: check these in Google Keyword Planner

1. Sign in at ads.google.com, then Tools, then Keyword Planner. It is free, but Google may ask you to set up an account. **Stop if it asks you to pay or start an advert.**
2. Choose "Get search volume". Set location to **India**. Run it once with language English and once with Hindi.
3. Paste the list. Save the file as `keyword-planner-india.csv` and share it with the next content session.

```
crypto futures me liquidation kya hota hai
liquidation kya hota hai crypto
liquidation price kaise nikale
leverage kya hota hai crypto me
hammer aur hanging man me kya fark hai
hammer vs hanging man
hammer candle kya hai
doji ke baad kya hota hai
doji candle kya hai
bullish engulfing kya hota hai
bull flag pattern success rate
bull flag vs pennant
candlestick patterns success rate
candlestick pattern crypto me kaam karta hai
candle kaise padhe
support resistance kya hai
double bottom pattern in hindi
telegram crypto signals fake or real
crypto signal group fake
crypto app fake kaise pata kare
crypto scam complaint
crypto stop loss kaise lagaye
position size calculator inr crypto
crypto liquidation calculator inr
crypto par tax kitna lagta hai
crypto tds refund
crypto futures tax india
usdt mehnga kyun hai
spot aur futures me kya fark hai
crypto signals
crypto signals free
crypto signals india
crypto signal kaise use kare
order block kya hota hai
fair value gap kya hai
liquidity sweep kya hota hai
rsi kya hota hai
market structure trading hindi
crypto trading course free hindi
three black crows pattern
crypto trading journal
crypto trading plan
kaunsa timeframe best hai crypto
```

Then, on an Indian phone, in a private window, search the ten most interesting ones. Note who is in the top five and whether any result is in Hinglish.

**How to read it:** low numbers are fine. A phrase with few searches and weak results is better for us than a big one we cannot win. A phrase showing no volume can still bring visitors, but do not build a new page only for it.

## Technical set-up

| Item | Where | State |
|---|---|---|
| Titles, descriptions, canonical links, language links, social preview text | `lib/seo/metadata.ts` | Built and tested |
| Sitemap (reviewed pages only) | `app/sitemap.ts` | Built and tested |
| Robots file | `app/robots.ts` | Built and tested. Blocks everything until the real address is set |
| Structured data | `lib/seo/structured-data.ts` | Article, Breadcrumb, Organization, Profile page, Dataset, Video |
| Old addresses to new ones | `lib/seo/redirects.ts` | Built and tested. The frontend switches it on in `next.config.ts` |
| Signals to lessons, patterns and terms | `signalLinks()` in `lib/seo/links.ts` | Built and tested |
| Related links and next lesson | `lib/seo/links.ts` | Built. Map in `docs/internal-links.md` |

**Never mark up signals or results as reviews, ratings or products.** They are not, and Google can penalise it.

**Structured data we left out,** after reading Google's documentation on 29 December 2026: FAQ (stopped on 7 May 2026), HowTo, Course info and Practice problems are not in the [gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery). Course list needs instructors leading a class. Education Q&A accepts flashcards only. Dataset helps Google Dataset Search, not normal results.

**Hinglish code:** we use `hi-Latn`. It is a valid tag, but Google does not mention it, so its effect is unproven. What Google reads is the visible text.

## 90-day plan

Day 1 is launch day, not today. Do not launch until the owner's review list in `docs/handover-content-seo.md` is done.

**Before day 1**
- Settle the name. Set `NEXT_PUBLIC_SITE_URL`.
- Switch on the redirects in `lib/seo/redirects.ts`.
- **Wave 1, about 55 pages per language:** How to use, About, FAQ, Risk, 3 scam pages, the study, the 32 free lessons, and the 15 most searched patterns. Tax pages wait for a CA.

**Days 1 to 30: get found**
- Add the site to Google Search Console and submit `/sitemap.xml`. Use URL inspection on 10 key pages.
- Put the site link in the Instagram and YouTube profiles.
- Publish 2 Reels and 1 YouTube lesson a week from `docs/social-plan.md`, each pointing to one page.
- Weekly, 20 minutes: which pages are indexed, and which searches show them.
- **Wave 2, from week 3, only if wave 1 is being indexed:** the other 30 patterns and the remaining guides.

**Days 31 to 60: earn a few links honestly**
- Publish the study data and code where people can download it.
- **Wave 3:** glossary terms, about 15 a week, starting with the ones lessons link to most.
- Send the study to 15 people by hand: Indian crypto and business journalists, college finance clubs, finance educators. Offer the data, not an advert. Never pay for a link.
- Embed each finished video on its page.
- Rewrite titles for pages that are shown often but rarely clicked.

**Days 61 to 90: follow the evidence**
- Take the 10 searches with the most impressions. Improve those pages first: a better example, a clearer answer near the top.
- Add at most 5 new pages, only where Search Console or Keyword Planner shows demand.
- Choose 3 pages for a proper Hindi version, written by a person.

**What to expect by day 90 (judgement):** most pages indexed, some impressions for long Hinglish phrases, few clicks. No traffic from big words. Do not panic and do not buy anything.

**At 6 months:** a page with no impressions gets improved, merged or removed. New pages that do reach the top 10 often do so early, so waiting longer rarely helps.

## Never

- Buy links or guest posts, or swap links in bulk.
- Publish pages in bulk with AI, or translate the site by machine.
- Make a new page for every spelling of the same question.
- Put a win rate or return for a period under 12 months in a title, description or share picture.
