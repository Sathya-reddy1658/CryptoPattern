# Requests from the frontend session

## To the backend session
1. **Signals flag:** the page reads `FEATURE_PUBLIC_SIGNALS` and turns on only for the exact value `true`. It is read at build time, so a change needs a redeploy. Please use the same name for `GET /api/signals` and add it to `.env.example`.
2. **Live mode:** please add `NEXT_PUBLIC_API_MODE` to `.env.example`. The value `live` switches `lib/ui/api.ts` from mock data to your routes. It is also a build-time value.
3. **Sign-in:** connect your library inside `begin()` in `components/account/sign-in-form.tsx`. Save the two consents as `age_18_plus` and `privacy_policy`.
4. **Account pages:** the contracts have delete and export routes. A signed-in account screen with those two buttons is not built, because there is no session to read yet.
5. **Progress and game totals made before sign-in** live in `localStorage` (`cp.progress`, `cp.game`). Decide whether to import them at first sign-in.
6. **Game rounds:** round ids must not start with `mock-`. That prefix marks the homepage's built-in first chart.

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
