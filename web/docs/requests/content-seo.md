# Requests from the content-seo branch

## Added in version 3, 29 December 2026

**Frontend**
1. **Course map.** Build the course from `content/course.json`: 8 levels, 40 lessons, titles, promises, access. PRO lessons have no page file. Their preview is `promise`, `opening` and `inside`.
2. **The full PRO text starts with the same opening.** Show it once, not twice, when a PRO member opens the lesson.
3. **Lesson fields:** `promise`, `summary` (3 lines, near the end), `module` (level), `access`, `videoBrief` (a note for the owner: never show it). Hide the video slot until `videoUrl` exists.
4. **A lesson is done when the reader marks "Do this now" as done** ("Abhi karo" in Hinglish).
5. **PRO page and homepage:** everything in `whenReady` stays hidden until that feature works.
6. **Paper trading** is linked from lesson 32. When the real page is ready, ask me for its search title and description.

**Backend**
7. PRO text is ready to import from `.worktrees/content-pro/web/content-pro`. The branch `content-pro` is local only.

## Still open from version 2

## Frontend

1. **Copy.** `content/<locale>/copy/*.json` has the words for the homepage, signals, results, academy, PRO and tools. Anything using the made-up prices in `home.json` must show `common.exampleLabel`. The owner chose headline **C** (`chosenHeadline`).
2. **Routes.** `/academy/<lesson>`, `/academy/patterns/<slug>`, `/academy/glossary/<slug>`, `/academy/guides/<slug>` (guides **and** safety), `/how-to-use`, `/about`, `/faq`, `/risk`, `/privacy`. The same under `/hinglish`. The sitemap always lists both homepages, `/signals`, `/results`, `/pro` and `/tools`, so these must exist before launch.
3. **Redirects.** Please add `lib/seo/redirects.ts` to `next.config.ts`. It covers every version 1 address, in both languages.
4. **3D patterns.** `content/shapes/<slug>.json`, one for each of the 45. Fields are explained in `content/README.md`. Show "Clean model, not real prices" (`copy/academy.json`).
5. **Real examples.** `study/examples/<slug>.json` has real failed and worked cases with candles. Bitcoin, except a few from Ethereum: read `symbol`.
6. **Pattern records.** If you show `successRate`, show `chanceRate` beside it. If `verdict` is `too-few`, say so instead of showing a big number.
7. **Lesson animations.** Frontmatter `animations`: draw `show` after the heading named in `after`.
8. **Anchors.** Headings need ids, because pages link to `/about#corrections`.
9. **Placeholders.** `[OWNER: ...]` text appears in pages, PRO prices and the PRO card. Hide it in public, highlight it in preview.
10. **Language.** Set `lang="hi-Latn"` on Hinglish pages (`LANGUAGE_TAG`).
11. **Metadata and structured data.** Helpers are in `lib/seo/README.md`. Set `metadataBase` with `siteUrl()`.
12. **Liquidation tool.** `study/lesson-facts.json` has how often each move happened. Fill `{share}` in `copy/tools.json` from it.
13. **Risk line.** `content/disclaimer.json` on marketing pages. The Hinglish text is an unapproved draft, so show the English too.
14. **`config/brand.ts`.** Add the owner's name when known, so articles can carry an author.
15. **Privacy.** `content/<locale>/pages/privacy.mdx` is a draft written from the backend's `docs/data-map.md`. Please use it in place of the text on `/privacy`. I did not write `/terms`.

## Backend

1. **`ContentType`**: add `"pages"`. Until then `lib/seo/site.ts` adds it as `PageType`.
2. **Frontmatter types**: add optional `module?: number`, `animations?: { after: string; show: string }[]`, `group?: string`, `chart?: string`.
3. **`PatternStudyResult`**: add optional `averageMoveAfterCosts`, `chanceRate`, `unclearRate`, `verdict`.
4. **`.env.example`**: `NEXT_PUBLIC_SITE_URL` (public address, no trailing slash).
5. **Signal `pattern`**: use a slug from `content/en/patterns`. The page, 3D shape and links then work by themselves.
6. **Results rules** in `copy/results.json` were written from `server/signals/results.ts` (50/25/25, 0.2% fees, 0.05% band). If those change, tell us.
7. **Sitemap for signals.** Single signal pages are not in the sitemap. If you want finished signals listed, we need a server function that returns their ids and closing dates.
8. **Your four points are done.** `/admin` and `/api` are blocked in `app/robots.ts`. `status` is always one line, and our checker fails otherwise. The privacy policy is drafted. No pattern page was renamed: all 15 from version 1 keep their names, and their old addresses redirect. If one is ever renamed, the redirect goes in `lib/seo/redirects.ts`.
