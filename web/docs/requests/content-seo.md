# Requests from the content-seo branch

## Frontend

1. **Routes.** Content expects `/lessons/<slug>`, `/patterns/<slug>`, `/guides/<slug>`, `/glossary/<slug>`, `/safety/<slug>`, list pages at `/lessons` and so on, and `/about`, `/method`, `/corrections`. The same under `/hinglish`. The sitemap always lists `/` and `/hinglish`, so **both home pages must exist before launch**.
2. **Drafts.** Do not show `draft` pages on the public site, or at least never with `[OWNER: ...]` text visible. In preview, please style placeholders so the owner can spot them.
3. **MDX.** Pages use tables, so the renderer needs `remark-gfm`, and `remark-frontmatter` or your own frontmatter step. All 106 pages compile with `@mdx-js/mdx` and those two plugins. Tables with 5 to 7 columns need sideways scrolling at 360 px.
4. **Risk line.** Show `content/disclaimer.json` on every content page, the homepage and share pictures.
5. **Language.** Set `lang="hi-Latn"` on Hinglish pages (`LANGUAGE_TAG` in `@/lib/seo`). `app/layout.tsx` has `lang="en"` fixed.
6. **Metadata and structured data.** Use the helpers in `lib/seo/README.md`. Set `metadataBase` in the root layout with `siteUrl()`.
7. **Pattern pages.** Draw the failed example from `study/examples/<slug>.json`. If you show the success rate, show `chanceRate` beside it. Do not show `averageMove` without "before costs".
8. **Quizzes.** Files in `content/<locale>/quizzes/`. The personality quiz has scoring and tie-break rules inside.
9. **Simulator and calculators.** `study/lesson-facts.json` has the day counts for 5x, 10x, 20x and 50x moves. "How often did this happen in one day?" would set ours apart from the calculators rivals already have.
10. **`config/brand.ts`.** Please add the owner's name and About link when the owner gives them, so Article data can carry an author. Social values should become full `https://` links.

## Backend

1. **`ContentType`** in `lib/contracts/content.ts`: add `"pages"` for About, Method and Corrections. Until then `lib/seo/site.ts` adds it as `PageType`.
2. **`PatternStudyResult`**: please add optional `averageMoveAfterCosts`, `chanceRate`, `unclearRate` and `verdict`. The files already contain them. Please also note that `averageMove` is measured in the direction the pattern predicts, before costs.
3. **`.env.example`**: add `NEXT_PUBLIC_SITE_URL` (public address, no trailing slash).
4. **Quiz ids**: lesson quizzes use `lesson-<slug>` and the personality quiz uses `kaunsa-trader-hai-tu`. Its outcomes are `naya`, `reels`, `jugaadu` and `thanda`.
