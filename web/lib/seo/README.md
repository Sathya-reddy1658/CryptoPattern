# SEO helpers

Owned by the Content and SEO session (branch `content-seo`). Import from `@/lib/seo`, in server code only.

```tsx
const page = getPage("hinglish", "patterns", slug);           // undefined if missing: call notFound()
export const generateMetadata = () => contentMetadata(page);  // also hubMetadata, sitePageMetadata, homeMetadata

<script type="application/ld+json"
  dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page, author), breadcrumbData(page)]) }} />
relatedLinks(page)                     // up to 6 links, both directions
neighbours(page)                       // previous and next
signalLinks(locale, signal.pattern)    // what to read next to a signal
```

- `/academy/guides/<slug>` serves two types: try `getPage(locale, "guides", slug) ?? getPage(locale, "safety", slug)`.
- `hubMetadata(locale, "lessons")` is for `/academy`. `sitePageMetadata` covers `/signals`, `/results`, `/pro` and `/tools`.
- Old addresses: `redirects.ts`. In `next.config.ts`: `redirects: async () => redirects`, imported from `./lib/seo/redirects`.
- Drafts get `noindex` and stay out of the sitemap. `status: "reviewed"` is the only switch.
- Set `NEXT_PUBLIC_SITE_URL` to the final address. Without it, `robots.txt` blocks everything.
- Any other page: `buildMetadata({ locale, title, description, path, alternates, index })`.
- A share picture must carry the risk line and must not show a win rate or profit.
