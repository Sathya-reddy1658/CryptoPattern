# SEO: how realistic is it for a new Indian crypto trading education site to rank in Google?

Research date: 29 Dec 2026. Source labels used below:
- **[Opened]** = page fetched and read (many through an automated page summary; Google docs and the rater guidelines were also checked against raw text for the key quotes).
- **[Snippet only]** = seen only in search results, not opened.
- **[Vendor]** = data from an SEO tool company that sells related products.

**Search tool limit:** the search tool used is US-only and is not Google India. The sites it returned show *who publishes on the topic*, not who ranks where in India. No Indian ranking positions were measured. Nothing below should be presented as "current Google India rankings".

## 0. Bottom line and prioritised plan

### Takeaway
Being number 1 in India for "learn trading" is not a realistic goal for a one-person new site in the next 1-2 years, and nobody can guarantee it. Ranking for a set of narrow crypto, Hinglish, calculator and "does this pattern actually work" searches is a plausible goal. The largest avoidable risk is launching about 180 short or templated pages that repeat what exchanges already say.

### Cited Findings
- Only 1.74% of 1M random new URLs reached the top 10 within a year; in a cleaner sample of 2M non-empty English pages it was 6.11%. The average #1 page is 5 years old and 72.9% of top-10 pages are over 3 years old (US keywords, published May 2025) — [Ahrefs](https://ahrefs.com/blog/how-long-does-it-take-to-rank/) [Opened, Vendor]
- Google's own rater guidelines give a Low-quality example that closely matches the risk here: a page of stock-picking advice whose content "is superficial and includes mostly commonly known information", with "no evidence that the author has financial expertise" — [Search Quality Rater Guidelines, Dec 2026, printed p.65](https://static.googleusercontent.com/media/guidelines.raterhub.com/en//searchqualityevaluatorguidelines.pdf) [Opened]
- Google: "a high quantity of pages doesn't make a website higher quality or more relevant to users" — [Google AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) [Opened, updated 2 Dec 2026]

### Inferences
**Goal-by-goal realism (researcher's judgement, not measured probabilities):**

| Goal | Realism |
|---|---|
| #1 for own brand name | High, if the final name is distinctive. "Crypto Pattern" is a generic phrase, so even brand searches will compete with ordinary pattern articles |
| Top 10 for narrow Hinglish, crypto-India and pattern-evidence searches | Plausible over 6-12 months; test early |
| Top 10 for single pattern names ("bull flag pattern") | Hard; exchanges and TradingView already publish on them |
| Top 10 for "candlestick patterns" or "crypto trading for beginners" | Unlikely in year 1 |
| #1 for "learn trading" / "trading kaise sikhe" | Not a sensible target. The searcher mostly wants stocks or general trading, so a crypto-only site is also a partial intent mismatch |

**Prioritised plan:**

*P0, before launch*
1. Choose a distinctive brand name, and use it identically on the domain, Instagram, YouTube and the app.
2. Launch with about 40-60 strong pages, not 250: about 15 patterns, 10 lessons, 5 guides, 3-4 tools, about 15 useful glossary entries, plus About, Methodology and Corrections pages. Add more only after the first set shows impressions.
3. Merge most of the 120 glossary terms. Keep single short definitions on one A-Z hub, and give a term its own page only when it has separate search demand plus an example, chart, calculation or tool. If thin term pages must exist for in-app tooltips, set them to `noindex`.
4. Give every pattern page something no exchange page has: own historical test results, a failed example beside a successful one, numeric rules, an INR risk example, and the creator's own annotated chart.
5. Serve full HTML from the server with real `<a href>` links, unique titles, self-referencing canonicals, a sitemap, and passing Core Web Vitals on mid-range Android phones. Keep heavy animation from delaying the main content or reacting late to taps.
6. Add an honest creator bio: real name, 4 years of trading, what is and is not claimed, no invented credentials. Have tax and legal pages reviewed by a named, qualified person.

*P1, months 1-3*
7. Publish the main original-data asset: "We tested N patterns on BTC/ETH/INR pairs", with method, sample size, fees, date range, downloadable data and unflattering results.
8. Ship tools: position size in INR, liquidation price in INR, futures fee and break-even, tax estimate. Search for a liquidation calculator in INR returned none, though that is only one US-based search.
9. Publish one YouTube video for each priority pattern and embed it on the matching page.
10. Check Search Console weekly. Use Google Keyword Planner with India as location before deciding which pages come next.

*P2, months 3-12*
11. Expand only the clusters that gain impressions. Improve or merge pages stuck outside the top 10 after about 6 months.
12. Pitch the data study to Indian crypto and business journalists, and to college finance clubs. Refresh it on a schedule.
13. Add Devanagari Hindi as human-edited versions of proven pages. Do not mass machine-translate.

*Do not do:* buy links, run bulk AI pages, publish paid guest posts with keyword anchors, set up several near-identical domains, or advertise "guaranteed" signal results.

### Gaps
- No probability can be given for this specific site. The Ahrefs percentages cover random URLs in all topics, mainly US or English data.

## 1. Who appears for these searches, and what page types win?

### Takeaway
The visible publishers are large brokers, exchanges and course marketplaces. For crypto pattern terms, global exchanges dominate the results seen. Several of their pages are generic, undated or defective, which leaves a quality gap but not an authority gap.

### Cited Findings
**What the US-based tool returned (publishers only, not ranks):**

| Query used | Publishers returned | Page type |
|---|---|---|
| trading kaise sikhe | Udemy, IG, Capital.com, Admirals, Finbold, TradingView India, Educba | Beginner guides and courses. Almost no Hinglish pages |
| learn trading India free course | Udemy, 5paisa Finschool, NSE India, mStock, Internshala, FinGrad, Class Central | Course hubs |
| crypto trading kaise kare hindi beginners | Udemy (Hindi), Trade Brains, CoinSwitch, Cashify, Binance, Cointelegraph, Coin Bureau, Sify | Step-by-step guides |
| crypto trading course free India beginners | Mostly Udemy, plus CoinDCX, Mudrex coverage, Business Insider India | Course pages and listicles |
| candlestick patterns in hindi | Bajaj Finserv, 5paisa, Angel One, ICICI Direct, Alice Blue | Long Hindi list articles from brokers |
| bull flag pattern crypto | Kraken (many country versions), TradingView, Binance, Bybit | Single-pattern explainers |
| hammer candlestick, Hinglish wording | OKX, Binance, Bybit, TradingView | English explainers; no Hinglish page returned |

- Example URLs: [Angel One Hindi](https://www.angelone.in/knowledge-center/share-market/10-candlestick-patterns-hindi) [Opened]; [Kraken India bull flag](https://www.kraken.com/in/learn/what-is-bull-flag) [Opened]; [Bajaj Finserv Hindi](https://www.bajajfinserv.in/hindi/candlesticks-patterns), [5paisa Hindi](https://www.5paisa.com/hindi/finschool/course/technical-analysis-course/candlestick-patterns/), [Bybit bull flag](https://www.bybit.com/en/learn/trading/what-is-a-bull-flag-pattern), [Trade Brains crypto guide](https://tradebrains.in/how-to-start-crypto-trading-in-india-step-by-step-guide-for-beginners/) [Snippet only]
- **Quality gap, Angel One:** the Hindi "10 candlestick patterns" page (about 2,000 words, updated 27 Jan 2026, byline "Team Angel One") has no original data. Its last FAQ answer is literally "I'm sorry, but I can't assist with that request.", which looks like unreviewed chatbot output (confirmed in the raw HTML on 29 Dec 2026) — [Angel One](https://www.angelone.in/knowledge-center/share-market/10-candlestick-patterns-hindi) [Opened]
- **Quality gap, Kraken:** the India bull flag page is dated 10 June 2024, has no named author, no failure rates and no India-specific content — [Kraken](https://www.kraken.com/in/learn/what-is-bull-flag) [Opened]
- **Authority gap (Semrush, November 2026 data, page updated 11 Dec 2026):**

| Site | Authority Score | Estimated organic visits/month | Source |
|---|---|---|---|
| zerodha.com | 66 | 3.77M (14.7K referring domains) | [Semrush](https://www.semrush.com/website/zerodha.com/overview/) |
| coindcx.com | 47 | 283.77K | [Semrush](https://www.semrush.com/website/coindcx.com/overview/) |
| mudrex.com | 44 | 104.9K | [Semrush](https://www.semrush.com/website/mudrex.com/overview/) |

  All [Opened, Vendor]. These are estimates.

### Inferences
- Broad searches reward course hubs and long guides from trusted brands. Single-pattern searches reward one focused explainer per pattern. "Calculate" searches reward working tools.
- Zerodha's top keywords are brand and login terms, so its total traffic overstates how much comes from education.
- Competitor pages can be weak and still be hard to beat, because their domains are old and heavily linked.
- The lack of Hinglish pages in the results is a hint, not proof. The tool is US-based and may handle Hinglish poorly.

### Gaps
- Real Google India results need checking from an Indian connection (incognito, mobile, English and Hindi settings). This could not be done here.
- "Learn trading", "crypto trading for beginners" and "candlestick patterns" were searched only in the variants shown above.
- YouTube results were not captured, though video probably matters a great deal for "kaise sikhe" searches.

## 2. Which topics look winnable?

### Takeaway
No reliable published India volume or difficulty figures were found for the target terms. The winnable list below is reasoning from competitor gaps and must be validated in a keyword tool before pages are written.

### Cited Findings
- **Volumes found (India, Semrush, November 2026) [Opened, Vendor]:** none are target education terms. They show that crypto demand is mostly price and brand lookups:
  - "btc to inr" 368,000; "shiba inu coin" 135,000; "mudrex" 27,100 — [Semrush, mudrex.com](https://www.semrush.com/website/mudrex.com/overview/)
  - "coindcx" 246,000; "coindcx login" 22,200 — [Semrush, coindcx.com](https://www.semrush.com/website/coindcx.com/overview/)
- 96.55% of about 14 billion pages get no Google traffic; the reasons given are no search demand, no backlinks and mismatched intent (published Dec 2023) — [Ahrefs](https://ahrefs.com/blog/search-traffic-study/) [Opened, Vendor]
- Tax calculators are already crowded: [TaxGuru](https://taxguru.in/tools/crypto-tax-calculator/), [KoinX](https://www.koinx.com/in/crypto-tax-calculator), [ClearTax guide](https://cleartax.in/s/crypto-tax-guide), [Finowings](https://www.finowings.com/financial-calculators/crypto-tax-calculator-india/) all appeared [Snippet only]
- Small India-focused trading sites do publish at this scale: OneTradeJournal lists "191 tools" with INR examples and states that it is not SEBI-registered — [OneTradeJournal](https://onetradejournal.com/glossary/candlestick-pattern) [Opened]. Its actual Google traffic could not be found.

### Inferences
**More winnable (validate first):**
- Evidence searches: "bull flag success rate crypto", "do candlestick patterns work in crypto", "[pattern] failure rate bitcoin"
- Comparison and confusion searches: "hammer vs hanging man", "bull flag vs pennant", "doji ke baad kya hota hai"
- Hinglish long-tail: "crypto futures me liquidation kya hota hai", "stop loss kaise lagaye crypto", "leverage kya hota hai crypto me"
- India-specific calculations: position size in INR, liquidation in INR, "TDS on crypto futures"
- Safety and trust: "Telegram crypto signals fake or real", "crypto signal results kaise check kare"
- Practice formats: "candlestick pattern quiz", "chart pattern game"

**Not winnable early:** learn trading, trading kaise sikhe, crypto trading, candlestick patterns, bitcoin price, best crypto exchange, technical analysis.

- Tax pages carry high accuracy risk and strong competition. Do them only with professional review.

### Gaps
- No India volume or difficulty for any of the nine requested searches. Sources to use: Google Keyword Planner (needs the owner's account), Google Trends, or an Ahrefs/Semrush trial.
- All example phrases above are proposals, not confirmed search terms.

## 3. What Google says: YMYL, E-E-A-T, scaled content, AI and thin pages

### Takeaway
Trading education can affect people's money, so Google applies a higher bar. AI-assisted writing is allowed, and page length is not a rule. Mass pages with little original value are the problem, however they were made.

### Cited Findings
- **YMYL:** Google's systems "give even more weight to content that aligns with strong E-E-A-T for topics that could significantly impact the health, financial stability, or safety of people". E-E-A-T "itself isn't a specific ranking factor" — [Google, helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) [Opened, updated 5 Oct 2026]
- "Of these aspects, trust is most important". Google "strongly" encourages accurate authorship information such as bylines. It has no preferred word count — [same page](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)
- **Rater guidelines (file dated 10 Dec 2026)** — [PDF](https://static.googleusercontent.com/media/guidelines.raterhub.com/en//searchqualityevaluatorguidelines.pdf) [Opened]:
  - YMYL Financial Security means "topics that could damage a person's ability to support themselves and their families" (PDF p.11).
  - First-hand experience is suitable for some finance content, such as reviews of a savings service. Advice on how to invest *for retirement* is listed under "information or advice best left to experts". Trading lessons are not named, but are a close neighbour (PDF p.28).
  - Untrustworthy pages have low E-E-A-T however experienced the author seems; the example given is a financial scam (PDF p.27).
  - The Lowest rating applies if "all or almost all" main content is copied, paraphrased, auto or AI generated, or reposted with "little to no effort, little to no originality, and little to no added value" (section 4.6.6, PDF p.42). Use of generative AI alone does not decide the rating (PDF p.43).
- Raters' scores do not directly influence ranking — [Google, using generative AI content](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content) [Opened]
- **Scaled content abuse:** "many pages are generated for the primary purpose of manipulating search rankings and not helping users... no matter how it's created". Listed examples include AI-generated pages without added value and automated *translating* or synonymizing — [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies) [Opened, updated 23 Nov 2026]
- **Doorway abuse** includes "substantially similar pages that are closer to search results than a clearly defined, browseable hierarchy" — [same page](https://developers.google.com/search/docs/essentials/spam-policies)
- **Site reputation abuse** concerns third-party content published on a host mainly for that host's existing ranking signals — [same page](https://developers.google.com/search/docs/essentials/spam-policies)
- **AI text:** Google calls it critical to manually fact-check and review all AI-generated content before publishing, including titles, meta descriptions, structured data and alt text — [Google](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content) [Opened]

### Inferences
- **120 glossary pages:** short is not a violation. 120 near-identical definitions that add nothing, made to catch searches, would be exposed. Merging them into a hub is the safer design.
- **60 pattern pages:** a shared layout is fine. A shared *text template with the pattern name swapped* is not. Test: if the pattern name is removed, could the page still be identified? If not, it is too thin.
- **Auto-converting English into Hinglish or Hindi in bulk** falls close to the "translating" example. Each version needs human editing and local value.
- Site reputation abuse is not a current risk. It would become one if the site later hosted broker-supplied or casino-style articles.
- Four years of trading supports the *Experience* part of E-E-A-T. It does not prove financial expertise. The site should teach and show evidence, not tell people what to buy.
- The signal results page can help trust only if every call, loss and edit is shown with timestamps. Selective wins would damage trust. See the separate regulation notes for whether signals are permissible.

### Gaps
- Google publishes no numeric limit for "too many" or "too thin" pages.

## 4. AI Overviews and AI Mode

### Takeaway
Expect fewer clicks from simple "what is" searches, which hits glossary pages hardest. Google says no special markup is needed. Original first-hand content and YouTube are the best-supported ways to be included.

### Cited Findings
**Availability in India**
- AI Mode launched in English in India, then began rolling out in Hindi on 8 Sept 2025 — [Google India blog](https://blog.google/intl/en-in/products/google-search-ai-mode-now-available-in-hindi/) [Opened]
- In Oct 2025 Google announced Bengali, Kannada, Malayalam, Marathi, Tamil, Telugu and Urdu, and said India has its largest user base for voice and visual search — [Google India blog](https://blog.google/intl/en-in/products/supercharging-search-for-india-new-languages-in-ai-mode-search-live-debuts/) [Snippet only]

**Click loss (none of these is India-specific)**
- An AI Overview correlates with a 58% lower click rate for the #1 page (300,000 keywords, desktop, Dec 2025; correlation, country not stated) — [Ahrefs](https://ahrefs.com/blog/ai-overviews-reduce-clicks-update) [Opened, Vendor]
- Informational searches, 2025 average organic click rate: 3.35% with no AI Overview, 2.07% when the brand is cited, 0.94% when it is not (53 brands; one account forms 47% of the last group). Organic click rate on searches with an AI Overview recovered from 1.31% in Dec 2025 to 2.36% in Feb 2026 — [Seer Interactive](https://seerinteractive.com/insights/aio-impact-on-google-ctr-2026-update) [Opened, Vendor]
- Same study: AI Overviews appeared on about 36% of informational searches, 8% of commercial and 5% of transactional, but 85.9% of question-format and 95.4% of comparison searches — [Seer](https://seerinteractive.com/insights/aio-impact-on-google-ctr-2026-update)
- An NP Digital India executive put finance click losses at about 20-25%. This is commentary, not a published study — [Social Samosa](https://www.socialsamosa.com/experts-speak/health-and-finance-ctr-drops-ai-overviews-disrupt-search-10924709) [Snippet only]

**What helps a page be cited**
- A page must be indexed and eligible for a snippet, and the site must be included in "Search generative AI features" in Search Console — [Google guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) [Opened]. Inclusion is the default, and the control reached all sites worldwide by 31 Aug 2026 — [Search Console help](https://support.google.com/webmasters/answer/16908024?hl=en) [Opened]
- llms.txt, special AI files, special schema and "chunking" are not needed. Google asks for "non-commodity" content with a unique point of view, and warns that making pages for every query variation can breach the scaled content policy — [Google guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- About 38% of URLs cited in AI Overviews also ranked in the top 10, down from about 76% in July 2025 (partly a method change). YouTube was 5.6% of all citations, and 18.2% of citations from outside the top 100 (863K searches, March 2026, country not stated) — [Ahrefs](https://ahrefs.com/blog/ai-overview-citations-top-10) [Opened, Vendor]

### Inferences
- Pure definition pages have the weakest business case. Tools, games, data tables, videos and personal case studies are harder to replace with an AI answer.
- A new site can be cited without ranking in the top 10, but this is not guaranteed and brings few clicks. Judge SEO by sign-ups and return visits as well as clicks.

### Gaps
- No rigorous 2026 study of AI Overview click impact in India, in finance in India, or for Hinglish searches was found.

## 5. Technical needs

### Takeaway
Server-rendered pages, good speed on mid-range phones and clean internal links matter most. FAQ, HowTo and Course info rich results are gone. Hinglish has a valid general language tag, but Google does not document support for it in hreflang.

### Cited Findings
**Speed and rendering**
- Core Web Vitals targets at the 75th percentile, mobile and desktop separately: LCP 2.5 s or less, INP 200 ms or less, CLS 0.1 or less — [web.dev](https://web.dev/articles/vitals) [Opened]
- Google renders JavaScript but queues it. Server-side or pre-rendering is still recommended because it is faster and not all bots run JavaScript. Links must be `<a href>`, and content should not depend on `#` fragments — [Google JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) [Opened]

**Languages**
- hreflang uses ISO 639-1 languages, optional ISO 3166-1 regions, and may state an ISO 15924 script. Google's only script examples are zh-Hant and zh-Hans. Versions must link back to each other or the tags are ignored — [Google localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions) [Opened, updated 21 Sept 2026]
- In the IANA registry, `hi` has the default script Devanagari ("Suppress-Script: Deva") and there is no separate entry for Hinglish — [IANA registry](https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry) [Opened]
- Google determines language from visible content, not `lang` attributes or the URL. It recommends separate URLs per language and advises against side-by-side translations and automatic redirects — [Google multilingual sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites) [Opened]

**Structured data status, Dec 2026**

| Type | Status |
|---|---|
| FAQ | Rich results ended 7 May 2026; markup harmless but shows nothing — [Search Engine Journal](https://www.searchenginejournal.com/google-drops-faq-rich-results-from-search/574429/) [Opened] |
| HowTo, Course info, Practice problem | Not in Google's current gallery — [Search gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery) [Opened] |
| Course list | Still supported, English only, at least 3 courses; needs instructors leading a roster of students — [Google Course](https://developers.google.com/search/docs/appearance/structured-data/course) [Opened, updated 8 Sept 2026] |
| Article, Breadcrumb, Organization, Profile page, Video, Software app, Dataset, Education Q&A, Image metadata | Still listed — [Search gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery) |

**Sitemaps and video**
- A site of about 500 pages or fewer with full internal links may not need a sitemap, but new sites with few external links likely do — [Google sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview) [Opened]
- For video results, Google wants a dedicated watch page where the video is the main content. A blog post with an embedded video does not count. YouTube description timestamps can define key moments — [Google video](https://developers.google.com/search/docs/appearance/video) [Opened]

### Inferences
- **Hinglish code:** `hi-Latn` (Hindi in Latin script) is well-formed under the general language-tag standard and fits Google's "language plus script" pattern. Google never names it, so treat its hreflang effect as unproven. Recommended set-up: `/en/`, `/hinglish/`, later `/hi/`; use `lang="hi-Latn"` on Hinglish pages for accessibility; add hreflang for `en-IN` and, later, `hi`; treat `hi-Latn` as a low-cost experiment. Write clear Hinglish titles and body text, because visible text is what Google reads.
- Choose one main language per URL. Mixing English and Hinglish paragraphs on one page weakens the language signal.
- Self-paced free lessons probably do not meet the Course list rule about instructors leading a roster. Do not force the markup.
- Suggested markup: Organization, ProfilePage for the creator, Article with author, BreadcrumbList, VideoObject on watch pages, SoftwareApplication for the app, Dataset for the backtest data.
- Internal linking: pattern hub to pattern page, to related patterns, to the matching lesson, tool and quiz, and back. No page should be more than about three clicks from home.
- Chart images: own SVG or compressed WebP/AVIF files, fixed dimensions, descriptive file names and alt text, and a caption stating coin, timeframe and date.

### Gaps
- No Google statement on Hinglish or `hi-Latn` was found.
- Google's image SEO page was not opened; the image advice above is general practice.

## 6. Earning links and authority ethically

### Takeaway
Honest pattern failure data is the strongest link asset available to this site. Published academic evidence on crypto patterns is thin and mixed, so a transparent study has news value. Buying links is the clearest way to be penalised.

### Cited Findings
- Links still correlate with ranking, but weakly: referring domains 0.255 and Domain Rating 0.131 (1M top US keywords, Jan 2025; correlation only). The link was stronger for informational than for commercial searches — [Ahrefs](https://ahrefs.com/blog/links-matter-less-but-still-matter) [Opened, Vendor]
- **Evidence the site can build on:**
  - A Bitcoin study (2012 to July 2020) of three classical patterns found only Engulfing useful; classical Harami lost money, while reversed versions of Harami and Kicker did better — [Cohen 2021, RePEc](https://ideas.repec.org/a/kap/rqfnac/v57y2021i3d10.1007_s11156-021-00973-6.html) [Opened, abstract]. Sources disagree on which reversed pattern had the 74.36% win rate, so do not quote it without the full paper.
  - A 2021 IEEE BigData paper on 23 large cryptocurrencies warned that patterns can give false signals; an author copy reports 68 patterns "of little use" — [IEEE](https://ieeexplore.ieee.org/document/9671826) [Snippet only; page would not load]
- **Tactics that break Google's rules:** paying money, goods or services for ranking links; excessive link exchanges; automated link building; paid articles that pass ranking credit; keyword-optimised anchors in guest posts and press releases — [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies) [Opened]
- Expired domain abuse, meaning buying an old domain mainly to use its ranking power for low-value content, is also listed — [same page](https://developers.google.com/search/docs/essentials/spam-policies)

### Inferences
- **Study design:** define each pattern by numeric rules *before* testing; use several coins and timeframes; include fees, slippage and delisted coins; compare against random entries; report sample sizes and uncertainty; publish code or data. Label results "historical, not a prediction".
- Pages that can earn links: the failure-rate study, a free chart-image library with attribution, embeddable calculators, a yearly "Indian crypto trader mistakes" survey, and a signal ledger that shows losses.
- Mark affiliate or exchange links with `rel="sponsored"`.
- Instagram builds brand searches and an audience, not direct ranking credit. YouTube has the better search case (section 4).

### Gaps
- No published success rate for digital PR by new Indian finance sites was found.

## 7. How long does ranking take?

### Takeaway
Most new pages never reach the top 10. Those that do often get there early, so a page with no traction after about six months should be improved or merged.

### Cited Findings
All from [Ahrefs, 15 May 2025](https://ahrefs.com/blog/how-long-does-it-take-to-rank/) [Opened, Vendor]:
- 1.74% of 1M random new URLs reached the top 10 within a year (5.7% in the 2017 study). Ahrefs suggests 6.11%, from 2M non-empty English pages, may be fairer.
- Of the pages that did reach the top 10, 40.82% did so within one month.
- 13.7% of top-10 pages are under one year old (22% in 2017).
- 94% of the pages never ranked for high-volume keywords.
- Chances fall considerably after about 6 months outside the top 10.

### Inferences
- Applied naively, 6.11% of 250 pages is about 15 pages. This is an illustration, not a forecast: good pages beat random ones, while a new finance domain faces a higher bar.
- Sensible checkpoints:
  - Month 1-2: pages indexed, first impressions.
  - Month 3-6: some long-tail top-20 positions.
  - Month 6-12: decide which clusters to expand or cut.
  - Month 12-24: earliest sensible time to consider mid-size terms.
- Until then, traffic will come mainly from Instagram, YouTube and direct visits.

### Gaps
- No study was found for new Indian domains, finance sites, or Hinglish content.

## 8. App store search for the matching app

### Takeaway
Both stores rank on relevant text plus user response. The controllable parts are a clear title, honest metadata, localised listings, good screenshots, stability and genuine ratings.

### Cited Findings
**Google Play**
- Ranking considers listing text, visual assets, and user signals such as ratings, reviews and downloads; exact weights are proprietary. Google suggests good translations, alt text on screenshots, regular updates and replying to users — [Play Console help](https://support.google.com/googleplay/android-developer/answer/4448378?hl=en) [Opened]
- Title limit is 30 characters. Titles, icons and developer names may not use emojis, store-performance claims such as "#1", or price promotions. Repeated or unrelated keywords and anonymous testimonials are not allowed — [Play metadata policy](https://support.google.com/googleplay/android-developer/answer/9898842?hl=en) [Opened]

**Apple App Store**
- Ranking uses text relevance (title, subtitle, keywords, primary category) and user behaviour (downloads, ratings and reviews). Promotional text does not affect ranking — [Apple](https://developer.apple.com/app-store/search/) [Opened]
- The keyword field holds 100 characters, comma-separated without spaces. Do not repeat words from the name or subtitle, and do not use competitor names. Custom product pages can be assigned keywords. App tags are generated from your metadata — [Apple](https://developer.apple.com/app-store/search/)

### Inferences
- Title pattern to test: "Brand: Chart Pattern Quiz" (must fit 30 characters). A learning or quiz position is clearer than "crypto signals", and avoids promising profits.
- Create separate English (India) and Hindi listings. Test Hinglish wording inside screenshots.
- Ask for a rating after a completed lesson or quiz streak, never in exchange for a reward.
- Link the website and app both ways, and give each tool page a relevant app prompt that does not cover the content.

### Gaps
- No India app-store keyword volumes were found. One tracker lists scores for a "Candlestick Pattern" app ([AppGoblin](https://appgoblin.info/apps/6458981761/keywords)) [Snippet only], but they are not India-specific.
- Store rules for crypto or signal apps are covered in the separate regulation and platforms notes, not here.
