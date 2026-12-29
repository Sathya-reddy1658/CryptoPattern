# Backend handover, version 2

Branch `backend`, in the worktree `.worktrees/backend/`. Pushed to GitHub on 29 December 2026. The repo stays public, as the owner decided. Not merged into `main`. Nothing was deployed or bought.

## Your prompt, item by item

| # | Item | Status |
|---|---|---|
| 1 | Signal engine | **Done.** Tracks waiting, entry, three targets, stop, breakeven and close, using real candles |
| 2 | Signals API | **Done.** Filters, 20 per page, single signal with its events. Locked signals contain no prices or reason |
| 3 | Results API | **Done.** 30 days, 90 days, all time. Losing and cancelled signals are always listed |
| 4 | Live prices | **Done.** 12 coins. The exchange is asked at most once every 15 seconds. If it is down, the last prices are sent marked as old |
| 5 | Admin on a phone | **Done, one part for you to confirm.** Posting takes 7 taps or fields. A script did it in 2 seconds on a phone-sized Chrome screen. Please time yourself on your own phone: the goal is under 30 seconds |
| 6 | PRO without payments | **Done.** Give or end PRO by email, recorded in the audit log. The payment interface is still empty |
| 7 | Waiting list | **Done, except real email.** Consent, limits, one-click removal and download work. No real email has been sent, because there is no email account yet |
| 8 | Lesson progress | **Done.** Unchanged |
| 9 | Quiz and candle game removed | **Done.** Routes, code, tests and tables. The candle cache stays |
| 10 | Signals switch | **Done.** One switch, in the admin panel under Settings |
| 11 | Sample data command | **Done.** `npm run signals:sample` |
| | Quality and tests | **Done.** See below |
| | Migrations on a new and an existing database | **Done.** Your local database was upgraded, not reset. Your account and all 108,533 saved candles are unchanged |
| | Neon | **Done.** Tables created in the live database, which has no accounts or signals yet. The site and the account and signal tests ran against a separate Neon test database, since deleted |
| | Vercel | **Not tested.** An empty project, `crypto-pattern`, exists in the owner's account: folder `web`, Singapore, Node 22. Nothing is deployed, and it is not linked to GitHub, because linking publishes on every push |

## What was checked

On 29 December 2026, on this Mac, with Postgres 16 and live Binance prices:

- **133 automated tests**, type check, lint and the production build all pass.
- **Real past prices.** 800 random signals were followed through two real periods: the crash of 19 May 2021, and 25 April 2021, when the exchange was down for almost five hours. A second, much simpler tracker that reads every single second found exactly the same events and prices for all of them. Running at random times gave the same answer as running once (240 signals).
- **Every endpoint** was called on the running production build.
- **The admin panel** was clicked through in Chrome at phone size. The only browser message was the missing site icon, which the frontend will add.
- **12 faults were added on purpose.** The tests caught 10. The other two were safety checks that a second safety check also covers. I added tests for both, and they are now caught.

## How a signal is followed

1. You post entry, stop and three targets. The server sets the time and saves the live price. It cannot be edited later.
2. It **waits** until the market reaches your entry. If that does not happen in the time you chose (one week unless you change it), it ends as cancelled, with no result.
3. Then it is **active**. Half closes at TP1 and the stop moves to your entry. A quarter closes at TP2 and the stop moves to TP1. The last quarter closes at TP3.
4. Results are after 0.2% fees (entry and exit together), without leverage.

When something is uncertain, the worse result for you is counted, so nobody can say the numbers are flattering:

- If one candle touches a target and the stop, the tracker looks inside it, first by minute, then by second. If even one second holds both, the stop counts and the event is marked "unclear".
- If the price jumps past your stop, the first price after the jump is used.
- A target touched in the same second as the entry is not counted at that moment.

A win means more than 0.05% profit after fees, not just reaching TP1.

## When tracking runs, and what it costs

Vercel's free plan allows a scheduled job only once a day, which is too slow alone. So tracking starts in three ways:

1. **When anyone uses the site**, at most once a minute. The price bar is on every page, so this covers any time someone is there.
2. **Once a day**, by Vercel's free schedule.
3. **Whenever an outside scheduler calls** `/api/cron/track` with the `CRON_SECRET`. This is optional.

**Running late never changes a result.** The tracker reads all candles since its last check, so after three days asleep it finds the same events at the same times. Only the moment you see them is later. Two runs at once cannot record anything twice: the code checks, and the database itself refuses.

If you later want checks every minute with nobody on the site (for example for alerts), Vercel's paid plan can do that. You would change one line in `vercel.json`.

A signal posted at the live price can show "waiting" for about a minute before it turns active.

## What you need to do

Ask me before any of these if you want help. Each needs your decision or your account.

1. **Public repo (decided).** Everyone can read the code and these documents, so never commit keys, passwords or people's details.
2. **Neon** (database). The project `crypto-pattern` was created on 29 December 2026 on your free plan: Singapore (Neon has no region in India), Postgres 16. Its tables are ready. Next: put its *pooled* connection string in Vercel's settings, with `sslmode=require` changed to `sslmode=verify-full`. Reset the database password in Neon first, because the first one was shown in a chat session on this Mac.
3. **Email.** Approve a Resend account, or name another company. It needs a domain you own. Until then nobody can receive a sign-in code or waiting list email on the live site.
4. **Vercel plan.** The free plan is only for personal or non-commercial use, says https://vercel.com/legal/terms. This site plans to sell PRO, so expect to need the paid plan, or ask Vercel support first.
5. **Binance data terms.** Their bulk data site rules out commercial use without a licence. I found no clear rule for the public prices we use. Ask Binance or your lawyer. Changing exchange means rewriting one file, `server/market/exchange.ts`.
6. **Lawyer.** Show them `docs/data-map.md`, the signals pages before you switch them on, and the results page. Ask in particular about showing results for periods under 12 months, which Indian advertising rules may restrict.
7. **Google sign-in on the live site** needs the return address `https://YOUR-SITE/api/auth/callback/google` in the Google client.

## First run on the live site

Set these names in Vercel's project settings, with the root directory set to `web`:

Most are ready in the private file `web/.env.vercel.local` in this worktree, which git ignores. Fill in the lines that say PASTE, then import the file under Settings, Environment Variables, for Production only. Delete it afterwards.

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon connection string |
| `AUTH_SECRET` | Output of `openssl rand -base64 32`. Changing it later signs everyone out, and breaks authenticator apps and waiting list removal links |
| `SITE_URL` | The site's address |
| `EMAIL_API_KEY`, `EMAIL_FROM` | From Resend |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the Google client |
| `CRON_SECRET` | Output of `openssl rand -hex 24` |
| `NEXT_PUBLIC_API_MODE` | `live` |

Then:

1. The live database already has its tables. After later updates that change them, run `npm run db:migrate` against it.
2. Sign up on the site, then run `npm run admin -- grant you@example.com`.
3. Go to `/admin/login` straight away, set up the authenticator app, and write the recovery codes on paper. Lost both? Run `npm run admin -- reset-mfa you@example.com`.
4. When the lawyer agrees, turn signals on under Settings.

On your Mac the settings already exist in `web/.env.local`, with signals on. There, `npm run signals:sample` adds about 24 example signals. I did not run it on your database. To clear them, run `npm run signals:sample -- --clear`. It never deletes real signals.

## Using signals

- **Post before the move.** The server sets the time, so old calls cannot be added.
- **Check the review screen.** A mistake stays forever. You can cancel while it waits, close early once it runs, or add a note.
- **Close early** uses the live market price, fetched by the server. If the stop was hit seconds before, that counts instead.
- **Free signals.** The oldest open signals are the free ones (2, unless you change it), so a free visitor never loses sight of a trade they are following.
- **Post the "latest hash" publicly every week**, for example on Instagram. Someone with full database access could rebuild the whole log, but cannot change a hash that is already public. It reveals nothing about locked signals.
- **Waiting list emails.** The download has a personal removal link for each person. Include it in every email.

## Choices I made

| Choice | Reason |
|---|---|
| 24 coins can be used for signals | Large coins with long price history. Adding one is one line in `server/market/symbols.ts` |
| 0.2% fees | 0.1% each way, the usual public rate for a small account. Each signal keeps the rate it was posted with |
| The signals list is worked out from the log | The log is the truth. The overview page warns if the two ever differ |
| Giving PRO again replaces the old period | Simpler to understand than adding days |
| "New signal" is the only admin page that needs JavaScript | It shows the live price and chart. The rest are plain forms, which are harder to attack |
| The sample command stops if the log has a real signal | Real signals must never be deleted or mixed with examples |

Shared files changed: `package.json` (removed `market:seed`, added `signals:sample`) and `vercel.json` (daily tracking, and running the site in Singapore, next to the database). No new libraries.

## For developers

`npm test` needs `TEST_DATABASE_URL`, pointing at any Postgres server where databases may be created, for example `postgres://localhost:5432/postgres`. Each test file makes its own temporary database and removes it. The real price recordings are in `tests/fixtures/`, made by `record.mjs`.

The signal code is in `server/signals/`: `engine.ts` (reads candles, no database), `state.ts` (what each event does), `log.ts` (saving), `tracker.ts` (when it runs), `view.ts` (who sees what), `results.ts`.

The version 2 migration stops if the signal log already has version 1 entries, because their format is different and they cannot be edited.

`drizzle-orm` and `drizzle-kit` are a release candidate pinned to the same version: upgrade them together.

Requests to the other sessions are in `docs/requests/backend.md`.
