# SEO: what the pages should call

From the SEO session (branch `seo-layer`), 29 December 2026. **All of it is built (7ad3c20). Kept as the reference for new pages.** All imports are from `@/lib/seo`, in server code only.
Replace `"en"` with `"hinglish"` in the Hinglish twin.

| Page | `metadata` | Structured data in the page |
|---|---|---|
| `/` | `homeMetadata("en")` | `toJsonLd(homeData("en"))` |
| `/academy`, `/academy/patterns`, `/academy/guides`, `/academy/glossary` | as now | `toJsonLd(hubBreadcrumbData("en", "lessons"))`, or `"patterns"`, `"guides"`, `"glossary"` |
| `/academy/[slug]` | `lessonMetadata("en", slug)` from `@/lib/seo`, not from `lib/ui/lesson-meta` | as now |
| `/paper-trading`, `/terms` | `sitePageMetadata("en", "paper-trading")`, `"terms"` | none |
| `/account`, `/journal`, `/journal/weekly-review`, `/sign-in`, `/paper-trading/replay` | `privateMetadata("en", "account")`, and so on with the same path | none |
| `/signals/[id]` | `privateMetadata("en", "signal")` | none |

Structured data goes in `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ... }} />`.
Afterwards `metaFor` in `lib/ui/page-meta.ts`, `replayMeta`, and `lessonMetadata` in `lib/ui/lesson-meta.ts` have no users.

Never write `openGraph`, `robots` or `alternates` in a page. The share image comes by itself from the page's address.

## Also needed

1. **Trust box** under every lesson, pattern, guide, word and safety page: `trustFor(page)`. It returns the author (missing until the owner's name is set), "Checked on" with the date, sources (may be empty: then no heading), "How we test", and "Report a mistake" (missing until there is an email address). Leave out whatever is missing.
2. **Contact page** `/contact` and `/hinglish/contact`: `contactPage(locale)` returns the words with the owner's details filled in, or `null` while any detail is missing: then call `notFound()` and show no menu link. Use `contactReady()` for the link in the footer. Tags: `sitePageMetadata(locale, "contact")`.
3. **The homepage sends an `[OWNER: ...]` note to the browser**, as `copy.text` and `copy.photo` of the "Who is behind this" part. It is not visible, but anyone can read it in the page source. Pass only the fields that are filled in.
4. **`lang`** in the first byte (A3): `en-IN` and `hi-Latn`.

Check with `npm run seo:check`. It builds into `.next-seo`, picks a free port, and does not touch your own build.
