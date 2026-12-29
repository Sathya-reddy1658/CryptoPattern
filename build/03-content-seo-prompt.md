# Prompt 3: Content, pattern study and SEO (start after the setup session says "Scaffold ready")

You are writing the launch content, running an original pattern study, and setting up SEO for Crypto Pattern, a crypto education site for Indian beginners.

**First, read all of these fully:**
1. `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/build/00-shared-brief.md` (rules, stack, folder ownership, content format)
2. `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/reports/Indian crypto trader psychology.md`
3. In `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/research_notes/Indian crypto trader psychology/`: `seo.md`, `content_and_trust.md` and `regulation_and_platforms.md`

The git repo is `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/` (already on GitHub) and the website app is in its `web/` folder, set up by an earlier session. Do not scaffold it again or run `git init`. Create your own git worktree of the repo on a new branch `content-seo` taken from `main`, and work in that worktree's `web/` folder. If `web/` is missing on `main`, stop and tell the owner.

## Why this matters
Google holds money topics to a high trust standard and treats mass-made, thin pages as spam. The site launches with about 50 strong pages, not 250. A page that swaps a pattern name into a template is the biggest mistake you can make. Every page needs something a rival page lacks.

## Part A: the pattern study (do this first; pages depend on it)
Test classic candlestick and chart patterns on Bitcoin and Ethereum history.
- Write the scripts in `study/`. Define each pattern with exact, written rules before testing.
- Report sample size, period, timeframe, fees assumed, how often it worked, how often it failed, and the average move. Save to `study/results/<studyId>.json`.
- Publish bad and unclear results too. Do not tune rules until a pattern looks good.
- Write the flagship article: "We tested these patterns on Bitcoin and Ethereum", with method and limits. It is education about the past, not a forecast.

## Part B: launch content (English and Hinglish)
- **15 pattern pages:** what it looks like, exact rules, its tested failure rate, one failed example, a risk example in rupees, common mistakes.
- **10 lessons**, beginner to advanced: candles, support and resistance, trends, market structure, timeframes, volume, risk and position size, leverage and liquidation, a trading plan, psychology. Each has a video placeholder, notes and a 3-question quiz.
- **5 guides:** crypto tax basics in India (flag disputed points, tell readers to ask a tax adviser), choosing a safe exchange without naming referral links, reading a signal, journalling trades, common beginner mistakes.
- **Scam safety set:** how fake signal groups work, how to check an app, what to do if cheated. This is the top learning request in India.
- **15 glossary pages** for terms that deserve depth, plus one A-Z page for short definitions.
- **Quiz questions** for "Kaunsa trader hai tu?" and text for About, Method and Corrections.

Writing rules: simple words, short sentences, rupee examples. Hinglish written fresh, the way a friend talks, not machine-translated. Mark every page `status: draft` for the owner to review. Where the owner's own experience belongs, leave `[OWNER: your story here]`. Never invent it.

## Part C: SEO
- `lib/seo/`: titles, descriptions, canonical links, language alternates for English and Hinglish, social preview data.
- `app/sitemap.ts`, `app/robots.ts`, and structured data that Google still supports. Check Google's current documentation: FAQ rich results have ended.
- An internal linking map so lessons, patterns and glossary link to each other.
- `docs/seo-plan.md`: target searches grouped by how winnable they look, a list for the owner to check in Google Keyword Planner from India, and a 90-day plan. Be honest: ranking first for "learn trading" is not realistic in the first 1 to 2 years; narrower Hinglish and calculator searches are.
- `docs/social-plan.md`: 30 Reel ideas and 10 YouTube lesson outlines tied to launch pages, following the hard rules.

## Not in scope
Page design, components, database, API, the mobile app. No buying links, no bulk AI pages, no bulk translation.

## Finish
Re-run the study from scratch to confirm the numbers reproduce, check every page against the hard rules, then write `docs/handover-content-seo.md` listing what the owner must review or record.
