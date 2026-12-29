# Launch day: getting the site into search

For the owner. One page, in order. Nothing here has been done yet, and no account has been made.

## Before the site is public

- [ ] The final address is chosen, and `NEXT_PUBLIC_SITE_URL` is set to it in Vercel (Production only). Without it, `robots.txt` keeps every search engine out.
- [ ] Your name and contact details are in `config/owner.ts`. Until then there is no author line, no contact page and no "Report a mistake" link.
- [ ] Every `[OWNER: ...]` note is filled in on the pages you want to publish.
- [ ] A lawyer has approved the privacy page, the terms, the contact page and the Hinglish risk text. Then take `terms` and `contact` out of `DRAFT_SITE_PAGES` in `lib/seo/hubs.ts`.
- [ ] You have read the first wave of pages (below) and marked each one yourself: `status: "reviewed"`, `reviewedBy: "your name"`, `reviewedOn: "2027-01-15"`. Pages you have not marked stay out of search. The checker refuses a page without a name and date.
- [ ] `npm run seo:check` ends with 0 problems.

Good to know: `/`, `/signals`, `/results`, `/pro`, `/tools` and `/paper-trading` have no review step. Search engines may have them from the moment the site is public.

## First wave

Start with pages that are useful by themselves and have our own data. About 25 in each language is enough.

1. About, How to use, Questions, Risk, Privacy.
2. Lessons 1 to 10.
3. `we-tested-45-patterns`, `how-we-test-patterns`, and the 5 patterns with the most test cases.
4. The three safety pages: fake signal groups, check a crypto app, what to do if cheated.

Then add 10 to 20 pages a week, as you read them. Publishing 330 pages in one day looks like mass-made content, which Google's spam rules warn about. The number is our advice, not a Google rule.

## The day the site goes online

- [ ] **Google Search Console** (free, with your Google account): add the site as a "Domain", and prove it is yours with the DNS record it shows.
- [ ] In Search Console, open "Sitemaps" and send `sitemap.xml`.
- [ ] Use "URL inspection" on the homepage and two lessons. It should say that the page can be indexed, and show the right canonical address.
- [ ] **Bing Webmaster Tools** (free): choose "Import from Google Search Console".
- [ ] IndexNow, for Bing and others (Google does not use it): `npm run indexnow -- --make-key`, put the site online again, look at `npm run indexnow`, then `npm run indexnow -- --send`.
- [ ] Send yourself a lesson link on WhatsApp and check the picture.

## In the first month

- [ ] Every week: Search Console, "Pages" (what is not indexed, and why), "Manual actions" and "Security issues".
- [ ] After changing pages: `npm run indexnow -- --send`.
- [ ] After six months: read the reviewed pages again. The admin SEO page marks them.

Expect weeks, not days. No setting can promise a place in the results.

## Your choices

- **AI robots:** `lib/seo/crawlers.json` lets AI search robots in and asks training robots to stay out. You can move names between the two lists. It is a request, not a lock.
- **Google's AI answers:** Search Console has its own switch. The training list has no effect on it.
