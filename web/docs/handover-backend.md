# Backend handover

## Security layer (29 December 2026)

On branch `backend`, on this Mac only. **Not pushed, not merged into `main`.**

| Item | What protects the site now |
|---|---|
| Who may come in | `tests/doors.ts` lists every API route and admin page with who may use it. The test tries each one as seven kinds of visitor. A new route that is not on the list fails the test |
| Browser rules | Scripts, frames and forms from other websites are blocked on every page. Admin pages run no scripts, except "new signal" |
| Security log | Admin panel, Security. Scrambled accounts and addresses, 365 days |
| Emails to you | Admin sign-in, locked admin codes, and a sharp rise in refused tries. At most one of each per hour |
| Accounts | Sign out on all devices. On https, cookies are tied to exactly this website |
| Admin | A code from the last hour for giving PRO, the waiting list file and settings |
| Safe start | A real site does not start with weak, missing or repeated secrets, test settings, or without https |
| Off switches | New accounts, assistant, signals, paper trading. Under Settings |
| GitHub | `.github/workflows/ci.yml`, `.github/dependabot.yml` and `SECURITY.md` are written, but do nothing until you push |
| Before each push | `npm run security:check` looks for keys and PRO lesson text. As a git hook it stops the push, for every branch in this repo. Already installed on this Mac. On another computer: `npm run security:hook` |
| Packages | They cannot run programs while being installed (`.npmrc`) |
| If something goes wrong | `docs/incident-plan.md` |
| Backups | Both databases every day at 13:30, the newest 14 of each |

### For developers

- `SITE_URL` must be exactly the address in the browser. `127.0.0.1` and `localhost` are not the same.
- New route: add it to `tests/doors.ts`. Wrap it in `route()` or `adminForm()`, answer with `json()`.
- To log a refusal, give `HttpError` a `note`. To log anything else, call `record()`. Never put an email, code, token, question or address in `detail`.
- An action that needs a fresh code: `adminForm(..., { freshCodeFor: "/admin/..." })`.
- `security.txt` appears by itself once `contactEmail` in `config/owner.ts` is real.
- Changing `AUTH_SECRET` signs everyone out, and admins must set up their phone again (`npm run admin -- reset-mfa`).

## Version 4: AI assistant and Weekly review (29 December 2026)

On branch `backend`, on this Mac only. **Not pushed, not merged into `main`, not switched on for visitors.**

| Item | Status |
|---|---|
| Assistant: Claude Haiku 5.5, search of our own lessons, calculators | **Done, and asked the real model.** The last four runs passed all 69 checks, but reading them still found a wrong sentence now and then. Eight runs cost $0.1096. Answers: `docs/assistant-check.md`. Still off for visitors |
| 69 test questions in both languages | **Ready.** All pass with a pretend model that misbehaves on purpose. The real run costs money, so it waits for your yes |
| Notice and 18+ before the first question | **Done.** The server refuses questions without it, from guests too |
| Limits: guests 3, free 5, PRO 50 a day | **Done.** Back at midnight, India time |
| Daily spending stop | **Done.** $0.50 a day, then search only. The admin overview shows each day's cost and the last problem |
| Journal in answers | **Done.** PRO only, and only after a yes each time |
| On and off switch | **Done.** `assistant`, under Settings. Off on the live site until you turn it on |
| Weekly review for PRO | **Done.** Plain sums, no AI |
| Paper trades | **Done.** Their own limit of 200, no longer part of the 20 free |

### How an answer is made

1. Fixed replies come first: what to buy, promises, predictions, someone in distress. The AI is never asked, it costs nothing, and help for someone in danger still works with no questions left.
2. The database finds the matching parts of our lessons. Only parts this person may read are looked at.
3. Claude gets those parts, the question and the recent chat. Emails, UPI ids, phone, Aadhaar, card and PAN numbers, wallets and keys are taken out where we recognise them. This is a safety net, not a promise.
4. Every sentence is checked before it is shown: advice, promises, predictions, numbers that were not in the lessons, links, and our own instructions. A bad answer gets one more try, then a prepared reply.

Claude can use calculators, search our lessons and fill in a paper order for the person to confirm. It cannot save, send, open an address or place anything.

### Good to know

- **No key, no credit, Claude down, or money used up:** the assistant shows matching pages instead.
- **The spending stop is strict.** The most a call can cost is set aside first. A call that breaks stays counted at that highest amount, so the admin number can be a little above the real bill, never below it for a normal call.
- **Also set a monthly limit in your Anthropic account.** Ours protects against heavy use of this site, not against a stolen key.
- **No words are kept** in the database or the logs. Tests check both. Anthropic keeps its own copy for a time: see `docs/privacy-assistant-draft.md`.
- **On this Mac all guests share one address**, so all guests together have 60 questions a day here.

### Asking the real model the test questions

`ASSISTANT_KEY_FILE=/path/to/.env.local TEST_DATABASE_URL=postgres://localhost:5432/postgres npm run assistant:check`

It reads only the key from that file, uses its own temporary database, stops at $0.25, and writes every answer to `docs/assistant-check.md`. Read the answers yourself too: the program finds broken rules, not poor explanations.

### What was checked

358 automated tests, type check, lint and the production build pass. On a running build I went through the notice, the 18+ step, an answer in pieces and a refusal, with the pretend model. 29 faults were added on purpose: the tests caught 26, and all 29 after I closed the gaps. After the later changes all 37 were caught. The key's name and the assistant's instructions are in no file sent to browsers.

### Before visitors can use it

1. The real check passes, every question.
2. The privacy page names Anthropic (draft ready), and the lawyer has seen it.
3. The notice with its 18+ button and the journal question are on screen.

New library: `@anthropic-ai/sdk`, the official one from Anthropic. New settings, all optional: `ANTHROPIC_API_KEY`, `ASSISTANT_MODEL`, `ASSISTANT_DAILY_USD`, `ASSISTANT_FAKE` (local only: test answers without AI or cost).

## Version 3: PRO tools (29 December 2026)

On branch `backend`, committed on this Mac only. **Not pushed, not merged into `main`.**

| Item | Status |
|---|---|
| Types for the frontend, first | **Done** |
| Price in one place | **Done.** ₹499 a month or ₹3,999 a year, in `config/plan.ts` |
| PRO lessons behind a server check | **Code done, lessons not in yet.** The content session is still writing them |
| Trade journal: 20 free, no limit with PRO | **Done.** Add, change, delete, export, statistics. Nothing is deleted when PRO ends. Trades can be marked as paper |
| Signal emails | **Done, except real email.** Tested with a fake sender. There is no email account yet |
| Trade breakdowns in admin | **Done.** Open a finished signal, then "Write a breakdown" |
| Level completion | **Done.** Follows `content/course.json` from the content session |
| Saved risk settings | **Done** |
| Export and account deletion include all of it | **Done** |
| Your local database | **Done.** Upgraded after a backup. Your account and all 108,533 saved candles are unchanged |

**What was checked:** 160 automated tests, type check, lint and the production build pass. 16 faults were added on purpose. The tests caught 15, and a new test now catches the last one. Every new address was called on a running build. A lesson with a secret mark was imported: the mark was not in any built file, and only an account with PRO received it. The breakdown form was used in Chrome at phone size.

### Keeping PRO lessons private

The repo is public, so the whole lessons must never be in it. They live on a local branch, `content-pro`, which must never be pushed. This command puts them in the database:

`npm run lessons:import -- /path/to/content-pro`

Run it again after any change. It checks every file first and changes nothing if one is wrong. The live database needs its own import later. The daily database backup on this Mac also contains them.

### Good to know

- **Signal emails** go out when a signal is posted, reaches its entry, hits a target, or ends. A trade that reaches TP3 sends five. They cover real signals only, never examples.
- **On this Mac**, "sending" writes the email to the site's log. Nobody receives anything until an email account exists.
- **Emails are only as quick as tracking.** Tracking runs when someone uses the site. For quick alerts with nobody there, something must call `/api/cron/track` every minute.
- **A failed email** is tried again after 10 minutes, up to 5 times within 23 hours. If the server crashes at the exact moment of sending, the email company recognises the repeat and drops it.
- **Admins** can open everything in PRO, but get signal emails only if their account also has PRO.
- **"Unlimited" journal** has a safety stop at 20,000 trades per person, so one account cannot fill the database.

### For you to decide

- **Price data licence, most important.** See point 5 under "What you need to do" below.
- The privacy policy must name the journal and account size. Show the lawyer `docs/data-map.md`.

Shared files changed: `package.json` (added `lessons:import`) and `next.config.ts` (keeps the course map with the server code). No new libraries.

# Version 2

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
5. **Binance prices need a written licence before the site goes public.** This corrects my earlier note that I found no clear rule. It affects the ticker bar, charts, signal tracking, results and paper trading.
   - Binance's data FAQ (https://github.com/binance/binance-public-data/blob/master/FAQ.md, read on 29 December 2026) says showing data to customers commercially needs an enterprise licence. A free feature, or a project that has not launched, can still count as commercial if it supports paid memberships. It lists selling signals as outside the personal permission.
   - That FAQ is about their downloadable files. It says the live prices we use fall under separate "API Market Data Terms". The paper trading session reports that those also allow only non-commercial use. I could not open those terms myself, so have the lawyer read them.
   - Next step: write to data.licensing@binance.com, or choose a price provider that sells display rights. Changing provider means rewriting `server/market/exchange.ts`, and the paper trading price feed.
   - Binance also says not to wait until launch if the development is already commercial, so ask before going further with PRO.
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
