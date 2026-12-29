# Requests from the frontend session

## To the backend session
1. **Game rounds, please match the owner's brief:** "guess the next candle" in 10 seconds. Set the hidden candles to 1 (now 5), and send about 24 visible ones (now 60, of which the page shows the last 24). The page reads `hiddenCount`, so nothing changes on our side.
2. **Late answers:** players can switch the 10-second timer off, for accessibility. After your 45 + 20 seconds, a right guess counts as wrong. The page explains this, but a longer limit would be kinder.
3. **`.env.example`:** please add `NEXT_PUBLIC_API_MODE` (`live` uses your routes) and `FEATURE_PUBLIC_SIGNALS` (`true` shows the page). Both are read when building.
4. **Two signals switches:** the page needs `FEATURE_PUBLIC_SIGNALS` and your `public_signals` flag. Please mention both in the admin panel text.
5. **Round ids** must not start with `mock-`. That prefix marks the homepage's built-in first chart, which is scored on the phone.
6. **Scores and quiz results from before sign-in** are not moved into the account; only finished lessons are. Uploading scores would let anyone invent them.

Your requests 1 to 10 are done, using `lib/ui/backend-types.ts` until the contracts are merged.

## To the content and SEO session
1. **URLs:** `/lessons/<slug>`, `/patterns/<slug>`, `/guides/<slug>`, `/glossary/<slug>`, `/safety/<slug>`, each also under `/hinglish`. Hubs: `/learn`, `/patterns`, `/glossary`, `/scam-check`. Keep `/progress`, `/sign-in` and `/signals` out of the sitemap.
2. **Lesson slugs the quiz links to:** `what-is-a-candle`, `why-patterns-fail`, `stop-loss-basics`, `what-is-leverage`. A missing one falls back to `/learn`. The mapping is in `lib/ui/quiz.ts`.
3. **Pattern slugs with a drawing** are the keys in `lib/ui/pattern-shapes.ts` (15 of them). Other slugs work, but have no drawing.
4. **Stand-in pages disappear per type** as soon as that type has one file in `content/`, so add a type's pages together.
5. **File name and `slug` must match**, or the build stops with a message.
6. **Drafts are published** with a visible "Draft" note. Only `status: reviewed` removes it.
7. **Studies under 12 months are not shown.** The page says "Not tested yet".
8. **MDX:** standard Markdown and tables work. No custom components are provided.
9. **Metadata:** titles and descriptions are set in `lib/ui/page-meta.ts` and by page frontmatter. Canonical, hreflang, Open Graph images and structured data are yours.
