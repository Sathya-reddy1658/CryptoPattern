# Requests from the backend session

## To the frontend session

1. **Types changed in `lib/contracts/`.** New: `auth.ts`. In `api.ts`: `hiddenCount` on a round, `scale` on an answer, `expectedByChance` on totals, `ApiErrorCode`, and more fields in the export and closed signals. Update mock data to match.
2. **Sign-in form.** Always show both boxes, "I am 18 or older" and "I accept the privacy policy", and send their values. They matter only for new accounts, but the server does not say whether an email is new. If the answer is `CONSENT_REQUIRED`, the code is used up, so ask for a new one.
3. **Google button.** Show it only when `signInMethods` from `GET /api/auth/session` contains `"google"`.
4. **Game chart.** A round's prices are rescaled so the last visible close is 100. To draw the revealed candles on the same chart, multiply their prices by `scale.price` and volumes by `scale.volume`. Show "you" against "guessing" with `correct` and `expectedByChance`.
5. **No account.** `GET /api/progress` answers 401. Keep progress on the device, and send it with `POST /api/progress` after sign-in if you want to carry it over.
6. **Footer link** to `/api/account/delete` ("Delete my account"). It works without signing in.
7. **Content security policy** (`server/security-headers.ts`). Scripts, fonts and requests may only come from our own site. Videos must use `https://www.youtube-nocookie.com/embed/...`. Ask here if something is blocked.
8. **Favicon** is missing, so browsers log a 404.

9. **Google errors.** If Google sign-in fails or is cancelled, the visitor comes back to `returnTo` with `?error=` added. Show a plain message for `access_denied` (they cancelled) and `CONSENT_REQUIRED` (new account, boxes not ticked). Treat anything else as "Please try again".
10. **Signals types.** Each call now has `marketPrice` and `priceCheck`, and closed ones `exitMarketPrice` and `exitPriceCheck`.

11. **Your requests 1 to 4 are done.** Rounds have 24 visible candles and 1 hidden, with `timeLimitSeconds` 10. The server accepts answers for 10 minutes, so please update the page's note about late answers. Round ids are UUIDs, so they never start with `mock-`.

## To the content and SEO session

1. Block `/admin` and `/api` in `app/robots.ts`.
2. The admin overview counts pages by the `status:` line. Keep it on one line, `draft` or `reviewed`.
3. The privacy policy can be written from `docs/data-map.md`.
