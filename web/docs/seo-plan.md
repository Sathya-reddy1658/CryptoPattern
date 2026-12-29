# SEO plan

Written 29 December 2026. Judgements are marked as judgements. Nothing here is a promise of rankings.

## The honest version

- **Ranking first for "learn trading" or "trading kaise sikhe" is not realistic in the first 1 to 2 years.** The sites there are old and heavily linked, and many of those searchers want shares, which we do not teach.
- In one large study, only 1.74% of new pages reached Google's top 10 within a year, or 6.11% in a cleaner sample ([Ahrefs](https://ahrefs.com/blog/how-long-does-it-take-to-rank/); the article does not name a country for these).
- **Narrower Hinglish, evidence and safety searches are plausible in 6 to 12 months.** That is a judgement, not a forecast.
- Until then, most visitors will come from Instagram and YouTube.
- We have **no search volumes for India and no Indian ranking data**. Every phrase below is a guess until the owner checks it.

## What we launch with

Per language: 15 patterns, 10 lessons, 5 guides plus the study article, 3 safety pages, 15 glossary pages, one A-Z page, and About, Method and Corrections. That is 53 pages in English and 53 in Hinglish. All are `draft` until the owner reviews them, and drafts are hidden from Google.

What each page has that a rival usually lacks: our own test numbers, a real failed example, exact rules, or a rupee sum.

## Target searches, by how winnable they look

"What we saw" comes from a few searches with a US-based tool on 29 December 2026. It shows who publishes, not who ranks in India.

### Group A: try to win first

| Search to test | Page | What we saw or why |
|---|---|---|
| crypto futures me liquidation kya hota hai | lessons/leverage-and-liquidation (Hinglish) | English results only, mostly global exchanges |
| hammer aur hanging man me kya fark hai | patterns/hanging-man (Hinglish) | Many Indian brokers in English, no Hinglish page seen |
| telegram crypto signal group asli ya nakli | safety/fake-signal-groups (Hinglish) | Security blogs and news, mostly English |
| do candlestick patterns work on bitcoin | guides/we-tested-15-patterns | Few careful tests, many unsourced claims |
| hammer / doji / engulfing failure rate crypto | each pattern page | Pages quote rates without method |
| crypto me stop loss kaise lagaye | glossary/stop-loss (Hinglish) | Judgement |
| usdt mehnga kyun hai india | glossary/stablecoin-usdt (Hinglish) | Judgement |
| liquidation price kaise nikale | glossary/liquidation (Hinglish) | Judgement |
| spot aur futures me kya fark hai crypto | glossary/perpetual-futures (Hinglish) | Judgement |

### Group B: possible later, with links or video

| Search to test | Page | Why it is harder |
|---|---|---|
| bull flag success rate | patterns/bull-flag | Some data sites already compete |
| hammer vs hanging man | patterns/hanging-man | Nearly every large Indian broker has a page |
| crypto tds 1 percent refund | glossary/tds-on-crypto | Tax sites, and it needs a CA's name for trust |
| crypto app fake or real check | safety/check-a-crypto-app | News sites are strong here |
| crypto scam complaint 1930 | safety/what-to-do-if-cheated | Government sites should and will rank first |
| best timeframe for crypto beginners | lessons/timeframes | Many general pages |

### Group C: tools (built by the frontend)

Position size and liquidation calculators in rupees. **Correction to our earlier research:** it found no rupee liquidation calculator. Our new search found several, from Finowings, Mudrex, CoinSwitch, CoinDCX and OneTradeJournal. So a calculator alone will not stand out. Ours needs something theirs lack: Hinglish, costs included, and "how often did this move happen in one day" from `study/lesson-facts.json`.

### Group D: do not chase in year one

learn trading, trading kaise sikhe, crypto trading, candlestick patterns, technical analysis, bitcoin price, best crypto exchange, crypto tax calculator.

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
| Related links and next lesson | `lib/seo/links.ts` | Built. Map in `docs/internal-links.md` |

**Structured data we left out,** after reading Google's documentation on 29 December 2026: FAQ (stopped on 7 May 2026), HowTo, Course info and Practice problems are not in the [gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery). Course list needs instructors leading a class. Education Q&A accepts flashcards only, and ours are multiple choice. Dataset helps Google Dataset Search, not normal results.

**Hinglish code:** we use `hi-Latn`. It is a valid tag, but Google does not mention it, so its effect is unproven. What Google reads is the visible text.

## 90-day plan

Day 1 is launch day, not today. Do not launch until the owner's review list in `docs/handover-content-seo.md` is done.

**Before day 1**
- Settle the name. Set `NEXT_PUBLIC_SITE_URL`.
- Review pages in this order: 3 safety, About, Method, the study article, 10 lessons, 15 patterns, the rest. Tax pages wait for a CA.
- Launching with 30 reviewed pages is better than 53 unread ones.

**Days 1 to 30: get found**
- Add the site to Google Search Console and submit `/sitemap.xml`. Use URL inspection on 10 key pages.
- Put the site link in the Instagram and YouTube profiles.
- Publish 2 Reels a week and 1 YouTube lesson a week from `docs/social-plan.md`, each pointing to one page.
- Weekly, 20 minutes: which pages are indexed, which searches show them.

**Days 31 to 60: earn a few links honestly**
- Publish the study data and code where people can download it.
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
