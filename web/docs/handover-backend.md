# Backend handover

Branch `backend`, in the worktree `.worktrees/backend/`. Committed on this computer only. **Not pushed**, because the GitHub repo is public. Nothing was deployed, bought or signed up for.

## What works

Checked on 29 December 2026 against a temporary Postgres 16 on this Mac, with real Binance price history.

| Part | What it does |
|---|---|
| Database | 21 tables, 2 checked-in migrations |
| Accounts | 6-digit email code. New accounts must confirm 18+ and the privacy policy |
| Price history | BTC, ETH, SOL, XRP, ADA in 5 timeframes. Fetched once, then served from our database. Finished candles only |
| Candle game | Guess the next candle: 24 shown, 1 hidden, 10-second countdown. Scored on the server, which accepts answers for 10 minutes so players can switch the timer off. Next candles that move less than 0.2% are skipped. Up and down are dealt equally, so guessing scores 50% |
| Progress | Lessons, quizzes, daily streak in India time. 2 freeze days, one earned back every 7 days in a row |
| Signal log | Private. Entries cannot be edited or deleted, each is chained to the one before, and results are after fees. The server saves the live market price with every open and close |
| Admin | `/admin`: overview, signal log, feature flags, audit log. Needs an email code and an authenticator app |
| Privacy | Download, delete while signed in, delete from an emailed link, consent records, `docs/data-map.md` |

**Checks run:** 77 automated tests, type check, lint and production build all pass. Every endpoint was called on the running production build, and the full admin flow was clicked through in Chrome. Six faults were added on purpose to confirm the tests catch them; all six were caught.

## Not tested, because the accounts do not exist

- **Neon.** Tested on ordinary Postgres 16 instead.
- **Real email.** Codes were printed in the terminal. The Resend code has never sent a message.
- **Real Google sign-in.** Confirmed for launch, but the keys are not in place yet. Tested with a fake Google reply: new account with and without the 18+ and privacy confirmations, returning person, cancelled sign-in, an email that first signed up with a code (both ways in reach the same account), and an email Google has not verified (refused).
- **Vercel**, including the daily clean-up job and whether Binance answers from Vercel's servers.

## Stubbed

- **Payments.** The plans table and an empty interface exist (`server/billing/`). There is no payment code.
- **Public signals.** Built, but off, and the address answers 404. Two switches must both be on to show the page: the `public_signals` flag in `/admin/flags`, and `FEATURE_PUBLIC_SIGNALS=true` in the settings followed by a new build. Leave both off until a lawyer has cleared it.

## What you need to do

Ask me before any of these if you want help. Each needs your decision or your account.

1. **Make the GitHub repo private**, or tell me pushing to a public repo is fine.
2. **Neon.** Approve creating a project. Pick the region closest to India and copy the *pooled* connection string.
3. **Email.** Approve a Resend account (or name another company). It needs a domain you own, so settle the name first.
4. **Google sign-in (confirmed for launch).** Being set up with you in the planning session. In the Google client, add these return addresses exactly:
   - `http://localhost:3000/api/auth/callback/google` for testing on this Mac
   - `https://YOUR-SITE/api/auth/callback/google` for the live site

   Put the keys in `web/.env.local` in this worktree, and later in Vercel's settings. Never commit them. Then try one real sign-in before launch. Until the keys exist, the Google option stays off and email sign-in still works.
5. **Binance data terms.** Binance's terms for its bulk data site rule out commercial use without a licence. I found no clear rule for the public API we use. Ask Binance or your lawyer before launch. Changing exchange means rewriting one file, `server/market/exchange.ts`.
6. **Lawyer.** Show them `docs/data-map.md`.

## First run, once Neon and email exist

1. In `web/`, copy `.env.example` to `.env.local` and fill it in:

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon connection string |
| `AUTH_SECRET` | Output of `openssl rand -base64 32`. Changing it later signs everyone out and breaks authenticator apps |
| `SITE_URL` | The site's address, for example `http://localhost:3000` |
| `EMAIL_API_KEY`, `EMAIL_FROM` | From Resend. To test without it, set `EMAIL_TRANSPORT=console` and read codes in the terminal |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the Google client. `SITE_URL` must match the return address set there |
| `CRON_SECRET` | Output of `openssl rand -hex 24` |
| `NEXT_PUBLIC_API_MODE` | `live` to use the real server. Empty shows sample data. Needs a new build |
| `FEATURE_PUBLIC_SIGNALS` | Leave empty. See "Stubbed" above |

2. Run `npm install`, `npm run db:migrate`, then `npm run market:seed` (about 15 seconds, fills the game's charts).
3. Sign up on the site with your email, then run `npm run admin -- grant you@example.com`.
4. Go to `/admin/login` straight away, set up the authenticator app, and write the recovery codes on paper.

Lost your phone and the codes? Run `npm run admin -- reset-mfa you@example.com`.

On Vercel, set the same names in the project settings and the root directory to `web`.

## Using the signal log

- **Start as soon as the database is live.** The time is set by the server, so old calls cannot be added later.
- **The market price is saved next to yours**, and is part of the hash, so it cannot be changed later.
  - More than 1% away: a warning page appears before anything is saved. Fix the price, or save it marked "far from market". This also happens for a planned entry the market has not reached yet.
  - No live price available, or a pair Binance does not list: the entry is saved at once, marked "price not verified". A misspelled coin pair lands here too, so check the spelling.
  - The check covers the entry and exit prices only, not the stop or targets.
- **Check before saving.** A typing mistake stays forever. Close that call and explain it in the note.
- **Post the "latest hash" publicly every week**, for example on Instagram. This matters: the chain shows if someone edits an entry, but anyone with full database access could rebuild the whole log. A hash already posted in public cannot be changed, so it proves the log was not rewritten. It reveals nothing about your calls.
- Results are the price move minus fees, without leverage. Calls closed in parts use one average exit price.

## Choices I made

| Choice | Reason |
|---|---|
| Better Auth for sign-in | Actively maintained, and supports email codes, Google and Drizzle. Its two-step feature covers only password sign-in, so the admin second step is our own code |
| Resend for email | One simple web request. Changing company means editing one file, `server/email.ts` |
| Admin pages without JavaScript | Fewer ways to attack them |
| `proxy.ts`, not `middleware.ts` | Next.js 16 renamed it |
| Public pages allow inline scripts in the security policy | Next.js needs this for pages built in advance, which is what makes them fast. Admin pages use the strict version |
| Limits per network address are generous | Many Indian mobile users share one address. Tighter limits use the email or account |

Shared files I changed: `package.json` (libraries and scripts; `@types/node` went from 20 to 22 because the test tool needs it), `next.config.ts` (security headers), and new `vercel.json` (daily clean-up).

## For developers

`npm test` needs `TEST_DATABASE_URL`, pointing at any Postgres server where databases may be created, for example `postgres://localhost:5432/postgres`. Each test file makes its own temporary database and removes it.

Drizzle is a release candidate (`1.0.0-rc.6`), chosen at setup. `drizzle-orm` and `drizzle-kit` are pinned to the same version: upgrade them together.

Requests to the other sessions are in `docs/requests/backend.md`.
