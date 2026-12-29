# Crypto Pattern: shared brief (all three sessions read this first)

## What we are building
A crypto-only trading education website for Indian beginners, run by one creator with 4 years of trading experience who also teaches on Instagram and YouTube. The mobile app comes later and is out of scope.

**Positioning:** the place where Indian beginners practise on real past charts and see honest results. It is not a tips channel. Rivals can copy a design; they cannot copy an honest, timestamped record.

**Working name:** "Crypto Pattern". The name is not final (a similar iPhone app exists). Keep the name, tagline and handles in ONE config file so they can change in one edit.

**Research:** read `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/reports/Indian crypto trader psychology.md` before starting. Notes behind it are in `../research_notes/`. Where this brief and the report differ, this brief wins.

## The audience
- Mostly men under 35, new to trading, many outside the big cities, on mid-range Android phones (360x800 screens, Chrome, patchy data).
- Pulled in by hope, FOMO and what friends do. Small-print warnings do not change their behaviour; showing risk in rupees at the moment of choice might.
- They trust clear, simple teaching more than profit screenshots. Their top learning request is spotting fraud.
- They prefer video and everyday language. Launch in English and Hinglish (Hindi in Latin letters). Build so Hindi and regional languages can be added later.

## Hard rules (legal and trust). Never break these.
1. Crypto only. Nothing on Indian shares, indices, F&O or tokenised stocks.
2. No profit promises, no "win more", no profit testimonials, no fake "live" feeds, no invented numbers or users.
3. Never show returns or win rates for any period under 12 months in anything that could be an ad (homepage banners, share cards, social previews).
4. Never use the words "currency", "securities", "custodian" or "depositories" about crypto in marketing copy.
5. Show the standard crypto risk disclaimer from the ASCI code on marketing pages. Copy the exact wording from the research notes (`regulation_and_platforms.md`).
6. Never quote a crypto loss rate. SEBI's 87.7% is stock-market F&O only; if used, label it as that.
7. Games are free. No stakes, no entry fees, no cash, crypto or voucher prizes. Points can never be bought or redeemed.
8. Reward learning, never trading: no confetti on trades, no profit leaderboards, no copy trading, no price-hype alerts.
9. No exchange referral or affiliate links.
10. Signals are NOT public at launch. Build a private, tamper-evident log for the owner. Any public signals page stays behind a feature flag that is off.
11. No payments at launch. No checkout code for any gateway until the owner has written approval from one.
12. 18+ only. No custody, no trade buttons, no exchange API keys, no personal trade advice. Everyone sees the same content.
13. Do not invent the owner's stories, trades or credentials. Leave clearly marked placeholders for them.
14. Ask the owner before deploying publicly, buying anything, creating paid resources, or creating accounts.

## Tech stack
- Next.js (App Router) + TypeScript, hosted on Vercel
- Postgres on Neon, with Drizzle ORM
- Tailwind CSS for styling; a motion library chosen by the frontend session
- Content as MDX files in the repo
- Check current official docs before choosing versions or auth libraries; do not rely on memory.

## Repo and branches
Git repo (already on GitHub): `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/`
Website app folder inside it: `web/`. All folder names below are inside `web/`. Never create a second git repo inside `web/`.

A setup session creates the Next.js scaffold in `web/` on `main` first. No build session scaffolds it again. Each build session works in its own git worktree on its own branch and only edits its own folders:

| Session | Branch | Owns |
|---|---|---|
| Backend | `backend` | `db/`, `server/`, `app/api/`, `app/admin/`, `lib/contracts/`, `middleware.ts`, `.env.example` |
| Frontend | `frontend` | `app/(site)/`, `components/`, `styles/`, `public/`, `lib/ui/`, `config/brand.ts` |

`lib/contracts/` starts with the types written at setup; the backend session owns changes to it.
| Content and SEO | `content-seo` | `content/`, `study/`, `lib/seo/`, `app/sitemap.ts`, `app/robots.ts`, `docs/` |

Rules: do not edit another session's folders; if you need something from one, write the request in `docs/requests/<your-branch>.md`. `package.json` is shared: add only what you need. Commit often. Your worktree is a copy of the whole repo, so the app is at `<your worktree>/web/`. Never merge into `main` or push to `main`; the owner decides that. You may push your own branch to `origin` only if the GitHub repo is private (check with `gh repo view --json visibility`); if it is public, ask the owner first.

## Shared contracts
**Locales:** English at `/…`, Hinglish at `/hinglish/…`. Separate URLs per language, one script per line, English numerals, ₹ with lakh and crore.

**Content files:** `content/<locale>/<type>/<slug>.mdx`, where type is `lessons`, `patterns`, `guides`, `glossary` or `safety`. Frontmatter: `title`, `description`, `slug`, `locale`, `type`, `level` (beginner | intermediate | advanced), `order`, `updated`, `status` (draft | reviewed), `videoUrl?`, `related[]`. Patterns add `direction` (bullish | bearish | neutral), `kind` (candlestick | chart) and `studyId?`.

**Pattern study output:** `study/results/<studyId>.json` with sample size, period, timeframe, fees assumed, success rate, failure rate and average move.

**API (backend builds, frontend calls; types live in `lib/contracts/`):**
- `GET /api/market/candles?symbol&interval&from&to` cached historical candles
- `GET /api/game/round` a past chart with the answer hidden; `POST /api/game/answer`
- `GET/POST /api/progress` lesson progress and streaks
- `POST /api/quiz/result` saves the quiz outcome
- `GET /api/signals` returns 404 unless the feature flag is on
- `POST /api/account/delete` and `GET /api/account/export`

Until branches are merged, the frontend uses mock data that matches these types.

## Performance targets
First load about 1 MB or less. Main content visible within 2.5 seconds on a mid-range Android phone. Text appears before any animation. Respect the reduced-motion setting.

## Definition of done (every session)
Your part builds with no errors, has been run and checked by you (not just written), and ends with a short `docs/handover-<branch>.md`: what works, what is stubbed, what the owner must do.
