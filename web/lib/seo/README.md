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

## `npm run seo:guard`

Compares a branch with a remembered state of the site and lists what each page lost: text, headings, links, described pictures, structured data, titles, weight, and what is hidden on a phone or without JavaScript.

| Command | What it does |
|---|---|
| `npm run seo:guard -- --baseline [branch]` | Remembers how every page is now. Default branch: `frontend-v2` |
| `npm run seo:guard -- <branch>` | Builds that branch merged with the baseline's commit, and compares |
| `--again` | Compares the saved result once more, without building |
| `--no-browser` | Skips Chrome. `--every-page` opens every page instead of one of each kind |
| `NEXT_PUBLIC_API_MODE=live` in front | Builds the signal pages from the test database and searches them for the hidden numbers of locked signals |

It needs the same two variables as the full check: `SEO_DATABASE_URL` (a test database, never a real one) and `SEO_PRO_FOLDER` (the folder with the PRO lessons). It builds in its own worktree `.worktrees/seo-guard`. Results are in `.seo-guard/`, which Git ignores. "Must be fixed" is a loss. "Check these" can be a choice of the design: read the page before you complain.

Renew the baseline after every merge into `frontend-v2`, or old findings come back.

## `npm run seo:map`

`search-map.json` holds one main search phrase per page and language. The command checks that every page has one, that no two pages want the same one and that the page says it. `-- --save` writes `docs/search-map.md`. A `title` in the map changes only the title in search results, not the headline.
