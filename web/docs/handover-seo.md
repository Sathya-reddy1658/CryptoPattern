# Handover: SEO layer

29 December 2026, branch `seo-layer`, local only. Every lesson is still a draft. How things work: `lib/seo/README.md`. For launch day: `launch-list.md`.

## Numbers

| | First run | Last run |
|---|---|---|
| Pages read | 380 | 390 |
| Problems | 1,010 | 0 |
| Pages with a share image | 0 | All 390. 370 images, because personal pages share one |
| Unknown academy addresses that answered 200 | 8 of 8 tried (found later) | 0 |

- The first run was made on `frontend-v2` a57bc68, with drafts shown as reviewed.
- The last run was made on `frontend-v2` b719a24 (with Backend's security work) merged into `seo-layer`. It compared every page with 603 sentences of the 16 PRO lessons and 29 hidden numbers of 6 locked example signals, and found none.
- In between: 337 after the shared page tags, 237 and then 42 as Frontend changed the pages.
- HTML size: the typical page was over 360 KB and is now 269 KB before compression. **That misses the brief's target of 200 KB.** Frontend measured both ways and kept the stylesheet inside the page, because a slow phone then shows the main content about a second sooner; as a separate file the typical page was 68 KB. The check now warns about pages half again as heavy as the typical one: both homepages (488 and 490 KB) and both pattern lists (422 and 425 KB).
- With drafts left as drafts, 12 pages may be indexed: home, signals, results, PRO, tools and paper trading, in both languages. The sitemap lists the same 12.
- Reading the whole site took 8 to 29 seconds on this Mac, depending on what else was running. A build took about a minute, much of it for the share images.

## Planted faults

- **In what the crawler read:** 52 planted, 52 caught. `npm run seo:check -- --faults` repeats this.
- **In real files, then rebuilt:** a duplicate title, a future date, a missing #anchor, a paragraph of a PRO lesson and a PLACEHOLDER were caught. A link to a missing lesson was **not**, because the site answered 200 for it. Site and check are both fixed.

## Line by line

| Part | State | Notes |
|---|---|---|
| A1 One path for tags | Done | ProfilePage data is written but unused, because there is no author name yet |
| A2 Share images, icons, manifest | Done | Largest checked by `seo:check`: all under 300 KB. Patterns with a success rate in the title show only their name. The images were not tried in WhatsApp: that needs a public address |
| A5 `seo:check` | Done | Added to the list: real 404s, `[OWNER` notes, robots.txt rules |
| A6 Data for the admin page | Done | `seoOverview()`. Backend builds the page |
| A7 AI robots | Done | `crawlers.json`. No llms.txt |
| A8 Trust box, contact page | Done | Frontend built the layout. `/contact` answers 404 until your details are in. Only 6 of the 164 English pages link to an outside source; the others show our own test, or no sources |
| A9 IndexNow, launch list | Done, never sent | The dry run and the refusals are tested. A real send is not: it needs the public site |

## Decisions I made

1. **`/paper-trading` may be indexed.** The page itself holds nobody's data; trades load in the browser after it opens. Replay, account, journal and sign-in are `noindex`.
2. **Terms and contact stay `noindex`** until the owner and a lawyer approve them.
3. **A single signal has no canonical link.** It is `noindex`, and its address is only known when somebody opens it.
4. **A long title drops "| Crypto Pattern"**, so that search results do not cut it.
5. **The privacy page now has the assistant, live price, paper trading, security log and backup sections.** It is still a draft.
6. **Approving a page needs a name and a date** (`reviewedBy`, `reviewedOn`). The content checker refuses it otherwise.

## Not done

- Nothing was tested with Google's Rich Results Test or Search Console: both need a public address.
- Loading speed on a slow phone (A4) is Frontend's to measure. The check only looks at HTML size.
- The Hinglish lines on the contact page and in the new titles have not been read by a second person.

## For the owner

1. Real name for the author line, legal name, address and complaints contact, in `config/owner.ts`.
2. A lawyer's approval of privacy, terms and contact.
3. AI training robots are asked to stay out. Is that what you want?
4. `config/brand.ts` has its own `email` placeholder. The contact page uses `config/owner.ts`.

## On this Mac

I made one test database, `crypto_pattern_seo_check`, with example signals. It can be deleted at any time. `crypto_pattern_dev` and `crypto_pattern_new` were not touched. No package was added.
