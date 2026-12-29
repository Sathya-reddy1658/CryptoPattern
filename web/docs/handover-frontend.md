# Frontend handover

Branch `frontend`, not pushed and not merged. Built and checked on 29 December 2026.

## Decisions for the owner

1. **Pick the look.** The site uses direction A for now. All three work across the site; change one line, `theme`, in `config/brand.ts`.
   - **A. Laal farsh** (`laal-farsh`): red-oxide courtyard floor, white rice-flour lines, bright powder. My pick: it looks like no other crypto site.
   - **B. Holi subah** (`holi-subah`): white floor, dark plum text. Calmer, best in sunlight, less memorable.
   - **C. Kadapa raat** (`kadapa-raat`): black stone. Dramatic, but closest to other crypto sites.
   - Compare: [first sketches, phone](design-directions/phone-a-b-c.png), [desktop](design-directions/desktop-a-b-c.png), [B and C on real pages](design-directions/themes-b-and-c-on-real-pages.png).
2. **Fill in the placeholders.** Instagram, YouTube and email go in `config/brand.ts`. Your story, legal name and address go in `components/views/trust.tsx`. Search for `PLACEHOLDER`.
3. **Get reviews.** Privacy, Terms and Risk are drafts and say so on the page: a lawyer should read them. A chartered accountant should check the tax page, including the 4% cess and the TDS limit.
4. **Check the Hinglish risk warning.** ASCI's exact text exists only in English. The Hinglish version is our translation. Web pages show both, but the Hinglish share card shows only the translation.
5. **The GitHub repo is public,** so nothing was pushed. Your research notes are already visible there. Make it private, or say that pushing is fine.

## The idea
You draw the next candle in rangoli powder with your finger, and then see what really happened. The same powder and kolam lines run through the patterns, quiz card and page tops.

| | |
|---|---|
| ![Drawing](frontend-screenshots/game-finger-drawing.jpg) | ![Answer](frontend-screenshots/game-answered.jpg) |

More: [home, desktop](frontend-screenshots/home-desktop.jpg), [home, Hinglish phone](frontend-screenshots/home-phone-hinglish.jpg), [score against a coin](frontend-screenshots/game-score-vs-coin.jpg), [simulator](frontend-screenshots/simulator-desktop.jpg), [simulator, phone](frontend-screenshots/simulator-phone.jpg), [quiz result](frontend-screenshots/quiz-result.jpg), [share card](frontend-screenshots/share-card.jpg), [scam checker](frontend-screenshots/scam-checker.jpg), [futures tax](frontend-screenshots/tax-futures.jpg), [patterns](frontend-screenshots/patterns-desktop.jpg), [draw a pattern](frontend-screenshots/pattern-draw.jpg), [learn, Hinglish](frontend-screenshots/learn-hinglish-desktop.jpg), [official handles](frontend-screenshots/official-handles-phone.jpg).

## What works
Every page exists in English and Hinglish.

- **Game:** 60 real charts (BTC, ETH, SOL, BNB) picked by a random generator, 10-second rounds, a timer you can turn off, streaks, and your score next to a coin toss.
- **Quiz:** five questions, four types, a lesson link and an Instagram story card. The risk warning fills the bottom fifth of the card.
- **Simulator:** ten real Bitcoin months, long or short, 1x to 50x, with survival counts from 970 real start days. Gains are never shown.
- **Tools:** position size, spot tax with TDS, and futures tax as two disputed readings.
- **Scam checker:** three paths. It never says "safe". It links to 1930 and cybercrime.gov.in.
- **Academy:** lessons, 15 pattern drawings (works, fails, draw it yourself), guides, safety pages, A-Z glossary.
- **Progress:** lessons and streak with two freeze days, saved on the phone without sign-in.

## What is stubbed
- **Lesson and pattern text:** placeholder notes until the content branch is merged.
- **Failure rates:** `study/results/` is empty, so every pattern says "Not tested yet". Reading a result file was tested with a temporary file, since deleted.
- **Backend:** mock data by default. Set `NEXT_PUBLIC_API_MODE=live` after the merge. Game calls were tested against made-up replies, not the real backend.
- **Sign-in:** the form checks input, then says sign-in is not switched on.
- **Signals page:** returns 404 unless `FEATURE_PUBLIC_SIGNALS=true`. With mock data it shows rows marked as samples.

Requests to the other sessions are in [requests/frontend.md](requests/frontend.md).

## Measured load
Lighthouse on the production build, run on this Mac at 360x800 with its slow-4G and 4x-slower-processor settings. One run per page. **Not tested on a real phone.**

| Page | Main content visible | Blocking time | Layout shift | Page weight | Performance | Accessibility |
|---|---|---|---|---|---|---|
| Home | 1.5 s | 70 ms | 0 | 446 KB | 99 | 100 |
| Home, Hinglish | 1.6 s | 60 ms | 0 | 448 KB | 99 | 100 |
| Game | 1.5 s | 70 ms | 0.038 | 342 KB | 99 | 100 |
| Quiz | 1.5 s | 60 ms | 0.014 | 341 KB | 100 | 100 |
| Hammer pattern | 1.5 s | 60 ms | 0 | 355 KB | 100 | 100 |
| Simulator | 1.5 s | 60 ms | 0.034 | 440 KB | 100 | 100 |
| Crypto tax | 1.5 s | 60 ms | 0.004 | 428 KB | 100 | 100 |
| Lesson | 1.5 s | 60 ms | 0.033 | 346 KB | 100 | 100 |

Targets: 2.5 s and about 1 MB. An earlier run of Home measured 2.0 s, so expect some variation.

## What was checked
- Build, type check and lint pass. Ten tests cover the money, tax, streak and luck maths: `npx tsx --test lib/ui/lib.test.ts`.
- All page types, in both languages, at 360 and 1366 px: no sideways scroll, no script errors, no problems from the automated accessibility scan (axe). One example of each content type was opened, not every pattern and glossary entry.
- 19 interaction checks in Chrome with a phone profile, including touch drawing, timer running out, lost connection, JavaScript off and reduced motion.
- Keyboard: skip link, slider and focus after an answer. Not tested with a screen reader, Safari or Firefox.

## Good to know
- **Opening animation:** the kolam settles in about a second, on wide screens only. Any tap, key or scroll ends it, so there is no Skip button. On phones, only the candles pour in. The footer has an animation switch.
- **Motion library:** none. Canvas and CSS were enough and keep pages light.
- **Refresh the charts:** `node lib/ui/mock/build-mock.mjs` downloads new real candles from Binance's public data.
- **Page language:** the server sends `lang="en-IN"` on the outer page for both languages. The Hinglish content carries its own language tag, and a script corrects the outer one.
