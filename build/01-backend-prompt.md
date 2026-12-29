# Prompt 1: Backend (start after the setup session says "Scaffold ready")

You are building the backend for Crypto Pattern, a crypto education website for Indian beginners.

**First, read both of these fully:**
1. `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/build/00-shared-brief.md` (rules, stack, folder ownership, API contracts)
2. `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/reports/Indian crypto trader psychology.md`

The owner is a trader, not a developer. Explain choices in plain words, and ask before creating accounts, paid resources or public deployments.

## Before you start
The git repo is `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/` (already on GitHub) and the website app is in its `web/` folder, set up by an earlier session. Do not scaffold it again, run `git init`, or change its structure. Create your own git worktree of the repo on a new branch `backend` taken from `main`, and work in that worktree's `web/` folder. Check that it builds first. If `web/` is missing on `main`, stop and tell the owner.

## Build
1. **Database (Neon Postgres + Drizzle).** Tables for users, sessions, lesson progress, streaks, quiz results, game rounds and scores, candles cache, signal log, feature flags, audit log, and plans/entitlements. Migrations checked in. Ask the owner before creating the Neon project.
2. **Accounts.** Email sign-in with a one-time code, plus Google sign-in. Check current docs and choose a maintained auth library. Age confirmation (18+) at sign-up. The site must be fully usable for learning without an account; an account only saves progress.
3. **Market data.** Fetch historical candles for BTC, ETH and a few major coins from a public exchange API, cache them in the database, and serve them from our own endpoint. Never call the exchange from the browser.
4. **Candle game.** Serve a random past chart with the future hidden, score the answer on the server, and store results. Record the "pure chance" baseline so the frontend can compare a player against it. Points are not purchasable or redeemable.
5. **Progress and streaks.** Lesson completion, daily streak with freeze days, quiz results.
6. **Signal log (private).** An admin-only form to record each call: coin, direction, entry, stop, targets, reason, time. Entries are append-only. Chain each entry to the previous one with a hash so later edits are detectable. Close-out records the result after fees. Include every trade, open ones too. The public endpoint returns 404 while the flag is off.
7. **Admin panel** at `/admin`: signal log, feature flags, content status overview, user count. Admin needs two-step login.
8. **Plans without payments.** An entitlements table and a provider-neutral interface with a stub. Write no gateway code.
9. **Privacy.** Account deletion that works from a web link, data export, consent records, and a short data map in `docs/` for the future DPDP rules.

## Security requirements
- Validate every input on the server. Rate-limit sign-in, game and write endpoints.
- Role checks on every admin route; audit-log every admin action.
- Secrets only in environment variables, with `.env.example` listing names but no values.
- Security headers, including a content security policy. No card or wallet data stored, ever.
- Tests for auth, the signal log's tamper check, game scoring and deletion.

## Not in scope
Page design, content writing, SEO files, the mobile app, payments, and public signals.

## Finish
Run the migrations and tests, exercise each endpoint yourself, then write `docs/handover-backend.md`. Report failures honestly, with the output.
