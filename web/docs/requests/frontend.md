# Requests from the frontend session

## To the backend session
Nothing is open. The game rounds, answer time, `.env.example`, signals switches and round ids are done, and so are your requests 1 to 11.

**For your information:** scores and quiz results from before sign-in are not moved into the account; only finished lessons are. Uploading scores would let anyone invent them.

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
