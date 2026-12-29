# SEO helpers

Owned by the Content and SEO session. Import from `@/lib/seo`, in server code only. What each page calls: `docs/requests/seo-pages.md`.

| File | What it does |
|---|---|
| `metadata.ts` | Every tag of a page, from one path. Pages never write `openGraph`, `robots` or `alternates` themselves |
| `hubs.ts` | Titles and descriptions of pages without a content file. `DRAFT_SITE_PAGES`: not approved yet |
| `structured-data.ts` | Organization, WebSite, Article, breadcrumbs, profile. No FAQ, HowTo, Course or Product data |
| `share.ts`, `share-image.tsx`, `app/og/` | Share images, made during the build. No win rate, profit or signal prices |
| `trust.ts` | Author, "Checked on", sources, "How we test", "Report a mistake". Only what is true |
| `contact.ts` | Contact and complaints page, `null` until `config/owner.ts` is filled in |
| `missing.ts` | Unknown academy addresses answer a real 404. Used in `next.config.ts` |
| `redirects.ts` | Old addresses |
| `crawlers.json` | Which robots may read the site |
| `overview.ts` | `seoOverview()` for the admin panel. Read only: nothing here can approve a page |
| `last-check.json` | The last saved result of `npm run seo:check` |

- A page is approved only by `status: "reviewed"` with `reviewedBy` and `reviewedOn` in its file. Everything else is `noindex` and not in the sitemap.
- Set `NEXT_PUBLIC_SITE_URL` to the final address. Without it, `robots.txt` blocks everything.
- `/academy/guides/<slug>` serves two types: try `"guides"`, then `"safety"`.

## `npm run seo:check`

Builds into `.next-seo` with drafts shown as reviewed, starts it on a free port, reads every page and stops with an error if something is wrong. Options are at the top of `scripts/seo/check.mjs`. `-- --faults` also plants faults and proves that each is caught.

- What it expects is in `scripts/seo/site.mjs`, the rules are in `rules.mjs`.
- `addresses.json` lists every address that ever worked. Never remove one: add a redirect. Add new ones with `-- --save-addresses`.
- The drafts switch (`SEO_CHECK_DRAFTS`) throws on Vercel and with any address but `https://seo-check.invalid`.
- In CI the PRO text is not there, so that comparison is skipped and says so. For locked signal numbers, set `SEO_DATABASE_URL` to a test database with example signals.
