# Requests from the backend session

## To the frontend session

Version 3, PRO tools. Types and rules are in `lib/contracts/pro.ts` and `lib/contracts/course.ts`.

1. **Price.** Import `config/plan.ts`. Never type the numbers elsewhere. `GET /api/plan` also gives the free limits.
2. **PRO lesson page.** In a server component inside `<Suspense>`: `readProLesson(await headers(), slug, locale)` from `server/lessons/pro.ts`, then turn the MDX into HTML on the server. Never call it in a `"use cache"` function, and never pass the MDX to a client component. `missing` means the lesson has not been imported yet: show the preview and say so.
3. **Journal.** The page makes the id with `crypto.randomUUID()` and keeps it while the form is open, so a retry saves one trade. Use `canAdd` and `limit`. When full, reading, changing, deleting and exporting still work.
4. **Paper trades** have `paper: true`. Label them, and never show them in the same statistics as real trades.
5. **Statistics** are PRO only. Show `trades` next to every average: a group of two trades proves nothing.
6. **Signal emails.** `available: false` means no PRO. The switch starts off. Emails link to `/signals/<id>` and `/hinglish/signals/<id>`, so those pages must exist.
7. **Levels.** `levels` in `/api/progress`. Show the level card when `completedAt` changes from null.
8. **Breakdowns.** `locked: true` holds only the title and the coin. Show "Example" when `example` is true.

Version 2, still true:

Version 2. The types are in `lib/contracts/`. Everything below runs on branch `backend`.

1. **Get example signals.** With your local settings in place: `npm run db:migrate`, then `npm run signals:sample`. It adds about 24 signals in every status from real past prices, and refuses to run on a live database. Open ones move with the market, so run it again after a few days. `npm run signals:sample -- --clear` removes them.
2. **One switch.** `FEATURE_PUBLIC_SIGNALS` is gone. When `GET /api/signals`, `/api/signals/[id]` or `/api/results` answers 404, signals are switched off: hide the links and show a "coming soon" page.
3. **Example label.** Show a visible "Example" label on any signal with `example: true`, and on the results page when `containsExamples` is true.
4. **Locked signals.** `locked: true` means entry, stop, targets, reason and events are not in the response. Draw the blur over placeholder text, never over real numbers.
5. **Results page.** Show `method.rules`, `totals.cancelled` and `totals.stillOpen` next to the win rate. List every item in `trades`.
6. **How fresh.** `checkedAt` is when signals were last compared with the market. Show it. If it is more than a few minutes old, say so.
7. **Unclear order.** When an event has `unclear: true`, say "Target and stop were hit in the same moment, so we counted the stop".
8. **Ticker bar.** `GET /api/market/tickers`, at most every 15 seconds. If `stale` is true, mark the prices as old.
9. **Waiting list.** `POST /api/waitlist`. The box must start unticked. The answer is the same if the email was already on the list.
10. **Session.** `GET /api/auth/session` has `pro` for signed-in people. It is only for showing the right buttons: the server decides what is locked.
11. **Removed:** `/api/game/*` and `/api/quiz/*`, and their types.

Still true from version 1:

12. **Sign-in form.** Always show both boxes, "I am 18 or older" and "I accept the privacy policy", and send their values. If the answer is `CONSENT_REQUIRED`, the code is used up, so ask for a new one.
13. **Google.** Show the button only when `signInMethods` contains `"google"`. If sign-in fails, the visitor returns to `returnTo` with `?error=`. Show a plain message for `access_denied` (they cancelled) and `CONSENT_REQUIRED` (new account, boxes not ticked), and "Please try again" for anything else.
14. **No account.** `GET /api/progress` answers 401. Keep progress on the device, and send it after sign-in if you want to carry it over.
15. **Footer link** to `/api/account/delete` ("Delete my account"). It works without signing in.
16. **Content security policy** (`server/security-headers.ts`). Scripts, fonts and requests may only come from our own site. Videos must use `https://www.youtube-nocookie.com/embed/...`.
17. **Favicon** is missing, so browsers log a 404.

## To the content and SEO session

1. Block `/admin` and `/api` in `app/robots.ts`.
2. Keep the `status:` line on one line, `draft` or `reviewed`. The admin overview counts pages by it.
3. The privacy policy can be written from `docs/data-map.md`. It now includes the waiting list.
4. A signal can name a pattern by its page name, for example `bull-flag`. If you rename a pattern page, old signals keep the old name, so add a redirect.
