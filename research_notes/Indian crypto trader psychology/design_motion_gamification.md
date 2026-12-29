# Design, motion and gamification for Indian mobile users (crypto education site + app)

Evidence tags: **[IN]** India-specific. **[GEN]** general population, not India-specific. **[Primary]** the original source was opened and read. **[Abstract/summary]** only the abstract, publisher page or search extract was seen. **[Secondary]** press or trade report. Research date: 29 Dec 2026.

## 1. First impressions, animation, 3D, page weight and speed: effect on trust, bounce and conversion

### Takeaway
Visual judgement forms in well under a second and favours clean, familiar layouts. Speed has the strongest business evidence, including Indian cases. Motion makes a site feel more fun and professional but was not shown to improve overall experience, and it hurts when it delays content, moves text or hijacks a task. No evidence was found that 3D raises trust or conversion.

### Cited Findings
**First impressions**
- [GEN] [Primary, authors' blog] Aesthetic judgements form within about 17-50 ms. Visually complex sites are rated less beautiful even when familiar; unfamiliar layouts are rated uglier even when simple — [Google Research](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/)
- [GEN, includes an India sample] [Primary] 2.4 million ratings from nearly 40,000 people: high visual complexity is disliked more than low-to-medium complexity, and complexity predicts appeal better than colourfulness — [Reinecke & Gajos, CHI 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf)

**Motion**
- [GEN] [Abstract/summary] 86 participants: a parallax site was rated significantly more fun and more professional-looking, but overall user experience did not significantly improve. Two participants had motion sickness and significant usability problems — [Frederick et al., Journal of Usability Studies 2015](https://uxpajournal.org/wp-content/uploads/sites/7/pdf/JUS_Frederick_Feb2015.pdf) (full PDF not readable; from search extract)
- [GEN] [Abstract/summary] N=295 online experiment: parallax affects engagement through perceived coolness and vividness, and through natural mapping and ease of use — [Wang & Sundar 2018](https://pure.psu.edu/en/publications/how-does-parallax-scrolling-influence-user-experience-a-test-of-t/) (page blocked; from search extract)
- [GEN] [Primary, expert usability observation, not an experiment] Motion hurts when effects delay content (near-blank screens on mobile), when text is tied to scroll speed, when it causes nausea or vertigo, and when users have a goal. It suits leisure browsing and brand expression. Advice: limit it to background images, keep it subtle, leave items static after first view, give visible navigation — [Nielsen Norman Group](https://www.nngroup.com/articles/parallax-usability/)
- [GEN] [Primary] In a trading interface, red/green flashing prices cut clicks on key investor information by 10% (12.3 to 11.2) and did not significantly raise trades — [FCA Research Note 2024](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf)
- [GEN] [Primary, company-reported] Motion can help at the right moment: streak-extension animations made new Duolingo learners +1.7% more likely to be active 7 days later. Test design is not described — [Duolingo](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
- [IN] [Primary] Google's India playbook recommends *subtle* animation to draw attention to tooltips, plus voice or video hints — [UX Playbook for Indian Languages, Google/Kantar](https://thinkwithgoogle.com/_qs/documents/13326/App_and_website_localization_for_Indian_users.pdf)

**Speed**
- [IN] [Primary] redBus: responsiveness (INP) fixes gave a 7% overall rise in sales. Main fixes were debouncing scroll handlers, smaller lazy-load batches (30 to 10) and fewer re-renders; search-page INP fell from about 870-900 to 350-370 ms — [web.dev](https://web.dev/case-studies/redbus-inp)
- [IN] [Primary] Economic Times: LCP 4.5 s to 2.5 s and CLS 0.25 to 0.09, with bounce rate down 43% overall — [web.dev](https://web.dev/case-studies/economic-times-cwv)
- [IN] [Primary] Flipkart: 2.6% lower bounce rate from better Core Web Vitals. Nykaa: 40% better LCP with 28% more organic traffic from Tier 2/3 cities. NDTV: LCP halved with 50% better bounce, *alongside other product changes* — [web.dev](https://web.dev/case-studies/vitals-business-impact)
- [GEN] [Primary] A 0.1 s mobile speed gain was associated with +8.4% retail and +10.1% travel conversion. 37 European/US brands, 30M+ sessions, late 2019, commissioned by Google, no redesigns during the study — [web.dev/Deloitte](https://web.dev/case-studies/milliseconds-make-millions)
- [GEN] [Abstract/summary] 53% of mobile visits are abandoned if a page takes over 3 s. Dated (2016), Google-authored — [Google](https://blog.google/products/admanager/the-need-for-mobile-speed/)

**Weight and 3D**
- [GEN] [Primary] Median mobile home page in 2025: 2,559 KB per the chapter figure (the text also says 2,362 KB); images 911 KB, JavaScript 632 KB — [HTTP Archive Web Almanac 2025](https://almanac.httparchive.org/en/2025/page-weight)
- [GEN] [Abstract/summary, developer agency] Three.js adds about 563 KB to a JavaScript bundle (likely before compression). On weaker devices, processing can take longer than downloading; rendering in a worker is suggested — [Evil Martians](https://evilmartians.com/chronicles/faster-webgl-three-js-3d-graphics-with-offscreencanvas-and-web-workers)

### Inferences
- The website can be bold, but boldness should come from colour, type, illustration and a few strong moments, not from crowding or unusual navigation.
- Use motion for the hero, section reveals and brand moments. Keep text, prices, risk warnings and sign-up steps still.
- Load text and the call to action first; add 3D afterwards, only on capable devices, with a static image fallback and reduced-motion support. A full 3D library would use most of a typical page's JavaScript allowance.
- Continuous scroll-driven animation is risky in India: redBus's gains came largely from *reducing* scroll-time work.
- Avoid flashing red/green tickers on teaching screens: they distracted from information in the FCA test.
- Web.dev results are vendor case studies, mostly before/after comparisons. They show direction, not a guaranteed uplift.

### Gaps
- No controlled study found on 3D/WebGL and trust, bounce or conversion, in India or elsewhere.
- No India-specific experiment found on animation preference or motion sickness.
- No study found that directly tests animation's effect on trust in a financial or crypto site.

## 2. How Indian users respond to language, icons, voice, colour, density, culture, humour and cricket

### Takeaway
The best-supported choices are everyday spoken language, one script at a time, Western numerals with lakh/crore and ₹, realistic labelled visuals, and voice as an *extra*. The common belief that Indians prefer very loud, dense design is not supported by the one large dataset found. Cricket and humour have recall evidence, but it is mostly commercial and tangled up with ad spend.

### Cited Findings
**Language and script**
- [IN] [Primary] 98% of Indian internet users use an Indian language, alone or with English; 45% of local-language users prefer content exclusively in regional languages; 63% would prefer *reading* exclusively in them. n=3,596 **urban** consumers, Jan 2021 — [Google/Kantar playbook](https://thinkwithgoogle.com/_qs/documents/13326/App_and_website_localization_for_Indian_users.pdf)
- [IN] [Primary] Playbook rules, from diaries and usability interviews with 72 users (36 Hindi, 18 Telugu, 18 Tamil; Kanpur, Indore, Nagpur, Muzaffarpur, Madurai and others) — [same source](https://thinkwithgoogle.com/_qs/documents/13326/App_and_website_localization_for_Indian_users.pdf):
  - Use colloquial words; textbook Hindi confuses. Transliterate technical terms with no everyday equivalent.
  - **Avoid mixing scripts in one line** ("Hairfall को रोकने" is marked wrong). Brand names and common acronyms can stay in English with the meaning in brackets.
  - Use English numerals, ₹, lakh/crore and 12-hour time; avoid "₹15k".
  - Translate everything, including errors, filters, T&Cs and image text. One English page can break the flow.
  - Typing in Indian scripts is hard even for fluent users; autocomplete should accept Hinglish typed in Latin letters.
- [IN] [Primary, advertiser case study] HDFC Mutual Fund's Hindi ads + Hindi landing page + Hindi call centre: 2x incremental conversions and 40% lower cost per acquisition on Discovery ads — [same source](https://thinkwithgoogle.com/_qs/documents/13326/App_and_website_localization_for_Indian_users.pdf)
- [IN] [Primary, dated 2017] 68% consider local-language content more reliable than English; 88% of Indian-language users are more likely to respond to an ad in their language; 70% face challenges with English keyboards; 60% named limited language support/content as the largest barrier. n=7,060, only people *not very comfortable* with English, so not all Indians — [KPMG-Google](https://assets.kpmg.com/content/dam/kpmg/in/pdf/2017/04/Indian-languages-Defining-Indias-Internet.pdf)
- [IN] [Primary] Vernacular-search users grew 3x and voice-search users 5x in a year; half of vernacular-search shoppers were new to online shopping; 70% came from tier-3 or smaller cities — [Bain/Flipkart 2022](https://www.bain.com/insights/how-india-shops-online-2022-report/)
- [IN] [Secondary, press summary; dated] Ad experiments by Krishna & Ahluwalia: English signals sophistication, Hindi signals belonging. English worked for luxuries; mixed Hindi-English suited necessities and unclear categories. Mattered for multinational firms, not local ones — [University of Michigan Record](https://record.umich.edu/?p=101528)

**Icons, voice and low literacy**
- [IN] [Primary] Mobile banking test with non-/semi-literate users in Bangalore: task completion 0% with text, 72% (13/18) with spoken dialogue, 100% (20/20) with a graphical interface plus voice instructions. Those who managed voice were faster (5.2 vs 13 min). Small, older sample (published 2011) — [Medhi et al., ACM ToCHI](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf)
- [IN] [Primary] The same paper cites earlier work finding static hand-drawn pictures better understood than photographs or icons — [Medhi et al.](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf). **Partly conflicts** with Google's playbook, which favours realistic, photographic visuals. Both agree abstract standalone icons fail — [Google/Kantar](https://thinkwithgoogle.com/_qs/documents/13326/App_and_website_localization_for_Indian_users.pdf)
- [IN] [Primary] Users missed the hamburger menu and misread a cart picture as a button. They wanted progress steps, browsing not just search, information *before* any lead form, and phone help over chat — [Google/Kantar](https://thinkwithgoogle.com/_qs/documents/13326/App_and_website_localization_for_Indian_users.pdf)
- [IN] [Secondary] 44% of internet users have used AI features (voice search, image search, chatbots, filters): 57% of ages 15-24, 52% of ages 25-44. 588 million (61%) watch short video. 57% of 958 million users are rural — [IAMAI-Kantar 2025 via Free Press Journal](https://www.freepressjournal.in/tech/indias-internet-user-base-crosses-950-million-in-2025-rural-growth-ai-adoption-and-short-videos-drive-surge)

**Colour and density**
- [IN data in a global study] [Primary; India values read off a chart, approximate] India's preferred colourfulness peaks at about 5.7, mid-table and *below* the US (6.1), UK and Singapore; Macedonia is highest (7.6), Finland lowest (about 3.6). India's preferred complexity is about 4.1, roughly equal to the US — [Reinecke & Gajos 2014, Fig. 6](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf)
- [GEN] [Primary] Lower education goes with a taste for more colour: peak 6.9 for pre-high-school vs 5.0 for doctorates. The complexity difference is small (4.7 vs 4.0) — [same source](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf)

**Cricket, celebrity, humour**
- [IN] [Secondary] IPL 2021 recall poll (n=879, ages 18-35): CRED's Rahul Dravid ad 17%, but its Jackie Shroff ad only 2% and Kumar Sanu 1%. Non-celebrity ads reached PhonePe 32%, Byju's 31%, Groww and Upstox 20% each; the pollster credits heavy media spending — [Campaign India](https://www.campaignindia.in/article/ms-dhoni-and-ranveer-singh-dominate-ipl-ad-recall-iihb-study/469207)
- [IN] [Abstract/summary] IPL 2025 day-after recall (20,000 respondents, 130+ brands): most viewers recalled 2-8 brands; 54% did not feel influenced by any — [MediaNews4U](https://www.medianews4u.com/only-1-in-4-recall-more-than-5-brands-is-your-ipl-spend-paying-off-edart-ipl25)

### Inferences
- Offer clear language modes: English, Hindi in Devanagari, and possibly Hinglish wholly in Latin script. Do not mix scripts inside a sentence.
- Hinglish suits headlines and humour; use plain, consistent wording for risk, tax and legal text.
- Pair every icon with a word; use illustrated, realistic scenes. Add listen-aloud to lessons rather than voice-only navigation.
- Medium-high colour with a simple layout fits the data better than maximum colour and density. The 2014 sample was self-selected online volunteers and probably skewed educated, so test with small-city users.
- Cricket works as an explanatory metaphor (run rate, risk per over) without fees, prizes or player likenesses. This is a design judgement, not a tested result.
- Humour appears to depend on the idea: the same brand's ads ranged from 1% to 17% recall.

### Gaps
- No direct experiment found comparing Hindi vs Hinglish vs English for app retention, learning or trust.
- No controlled evidence found on Indian motifs (rangoli, truck art, festivals) improving conversion or trust.
- No isolated effect of humour or cricket on app retention found.
- IAMAI-Kantar 2025 press coverage gave no language or shared-device figures. The Krishna & Ahluwalia paper itself was not read.

## 3. Phones, networks, browsers and data limits in India, 2025-2026

### Takeaway
Design first for Chrome on Android at about 360 px wide on a US$100-200 phone. Average data use is huge and most new phones are recent, so the constraint is more often processor, memory and patchy signal than monthly data. The older installed base still matters.

### Cited Findings
- [IN] [Primary] Mobile OS, Nov 2026: Android 94.75%, iOS 5.2% — [StatCounter](https://gs.statcounter.com/os-market-share/mobile/india)
- [IN] [Primary] Mobile browsers, Nov 2026: Chrome 90.71%, Opera 4.22%, Safari 2.9%, UC 1.1%, Samsung Internet 0.65% — [StatCounter](https://gs.statcounter.com/browser-market-share/mobile/india)
- [IN] [Primary] Android versions, Nov 2026: v16 38.03%, v15 19.14%, v14 9.25%, v13 9.54%, v12 6.56%, v11 6.12%; about 11% are on other versions — [StatCounter](https://gs.statcounter.com/android-version-market-share/mobile/india)
- [IN] [Primary] Top screen sizes, Nov 2026: 360x800 (15.36%), 393x873 (6.57%), 384x832 (4.36%), 385x854 (3.9%) — [StatCounter](https://gs.statcounter.com/screen-resolution-stats/mobile/india)
- [IN] [Primary] Q1 2026 shipments: under US$100 8% (was 18%), US$100-200 45%, US$200-400 27%, above that about 21%; average price US$302 — [IDC](https://www.idc.com/resource-center/blog/india-smartphone-market-q1-2026/)
- [IN] [Secondary, IDC release] Q3 2026: shipments fell 23.3%; average price a record US$371 (+26.1%); US$100-200 still the largest band at 40.6%; sub-US$100 only 1.9%; 4G phones 10.4% of shipments — [iConnect007](https://iconnect007.com/article/152471/india-smartphone-shipments-drop-233-in-q3-2026-amid-rising-prices/152468/ein)
- [IN region incl. Nepal and Bhutan] [Primary] Data per smartphone: 37 GB/month in 2025, 41 GB in 2026, 77 GB forecast for 2032. 5G: 570 million subscriptions, 44% of the total in 2026; 4G still about 510 million — [Ericsson Mobility Report, Nov 2026](https://www.ericsson.com/4ae700/assets/local/reports-papers/mobility-report/documents/2026/ericsson-mobility-report-november-2026.pdf)
- [IN] [Abstract/summary, not opened] Median mobile download 131.77 Mbps in Aug 2025 (Ookla) — [TelecomTalk](https://telecomtalk.info/india-sees-median-mobile-download-speed-jump/1000114/). Operator averages vary widely in Q1 2026: Jio about 115, Airtel about 84, Vodafone Idea about 29 Mbps (SpeedGeo) — [TelecomTalk](https://telecomtalk.info/jio-leads-mobile-speeds-india-speedgeo-q12026/1006590/)
- [IN] [Primary, dated 2017] Among people who *stopped* using the internet, 60% cited cost and limited access — [KPMG-Google](https://assets.kpmg.com/content/dam/kpmg/in/pdf/2017/04/Indian-languages-Defining-Indias-Internet.pdf)
- [IN] [Primary] Comparable app size: Varsity on iOS is 32.1 MB — [App Store](https://apps.apple.com/in/app/varsity-by-zerodha/id1474610753)

### Inferences
- Suggested working targets (judgement, not from a source): initial load about 1 MB or less, LCP 2.5 s or less, INP 200 ms or less, tested on a real US$100-200 Android phone with 4G throttled.
- Rising prices mean people will probably keep phones longer, so shipment data overstates how good the average phone in use is.
- Averages hide heavy users and home Wi-Fi. Do not autoplay large video on mobile data; let lessons be saved offline.
- iOS is small overall but richer: Apple had 9% of Q1 2026 shipments and 28% of value ([IDC](https://www.idc.com/resource-center/blog/india-smartphone-market-q1-2026/)). Ship Android first if sequencing is needed.

### Gaps
- No reliable 2026 figure found for RAM or chipset mix in India's installed base.
- No TRAI figures or measured rural-vs-urban speed consistency obtained.

## 4. Gamification in learning and in trading apps

### Takeaway
Gamification gives small-to-moderate learning gains when it rewards *learning*. The same tools attached to *trades* raise trading and risk-taking in randomised trials. So reward lessons, quizzes and risk habits; never reward trade count, trade size or profits.

### Cited Findings
**Learning: for**
- [GEN] [Abstract/summary] Meta-analysis: cognitive g=0.49 (95% CI 0.30-0.69, k=19, N=1,686); motivational g=0.36 (0.18-0.54). The cognitive effect held in rigorous studies; motivation and behaviour effects were less stable — [Sailer & Homner 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w)
- [GEN] [Abstract/summary] A 2023 meta-analysis of 35 interventions found a smaller effect on intrinsic motivation, g=0.257 — [ETR&D 2023](https://link.springer.com/article/10.1007/s11423-023-10337-7)
- [GEN] [Primary, company-reported] Duolingo results:
  - Letting *one lesson* keep the streak, separate from the daily goal: +3.3% day-14 retention, +1% daily actives, +10.5% learners on a streak. Downside: fewer learners hit daily goals — [Duolingo](https://blog.duolingo.com/improving-the-streak)
  - Allowing two streak freezes: +0.38% daily actives — [Duolingo](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
  - Learners reaching a 7-day streak are 3.6x likelier to finish a course. This is **correlation**, not proof — [Duolingo](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
  - Leaderboards: +17% learning time, and highly engaged learners tripled. A game-style moves counter did **nothing**; referrals added only 3% new users; the team limited notification volume to protect the channel — [former CPO Jorge Mazal](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth)

**Learning: against**
- [GEN] [Abstract/summary] 16-week class study (small, about 71 students): the badge-and-leaderboard course had lower motivation and, through that, lower final exam scores — [Hanus & Fox 2015](https://www.smhp.psych.ucla.edu/pdfdocs/gamil.pdf). A later corrigendum exists; its content was not checked.
- [GEN] [Primary, university summary] Breaking a streak is especially demotivating. Avoid "you broke your streak" messages; allow flexible ways to continue — [University of Delaware on Silverman & Barasch](https://udel.edu/udaily/2024/march/power-of-streaks-motivation-jackie-silverman); paper: seven studies — [JCR record](https://experts.colorado.edu/display/pubid_328380)

**Trading: harm evidence**
- [GEN, Canada] [Primary, regulator summary] Randomised trial, n=2,430: near-worthless points for trading led to **39% more trades**; a top-traded list made people 14% more likely to trade the listed stocks — [OSC investor site](https://www.getsmarteraboutmoney.ca/learning-path/research-reports/gamification-other-behavioural-techniques/)
- [GEN, Canada] [Primary] Follow-up trial: a social feed (+12%) and copy trading (+18%) pushed volume into promoted stocks. The report recommends regulators consider limits on points, top-traded lists, social feeds and copy trading — [OSC/BIT 2024](https://www.bi.team/wp-content/uploads/2024/10/Gamification-Revisited-Final-Report-V11-09.24.2024.docx.pdf)
- [GEN, UK] [Primary] Over 9,000 consumers: push notifications +11% trades; points with prize draw +12%; share of trades in risky assets +8% and +6%. **Null results:** flashing prices and trader leaderboards did not significantly raise trade counts, and no feature left a significantly riskier final portfolio. Some subgroup effects were larger for low-literacy users, women and ages 18-34 — [FCA 2024](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf)
- [GEN, UK] [Primary] Real app data: the median user of feature-heavy apps made 7x more trades, had worse returns, and large losses were 4.8 percentage points more common. **Not causal**; virtually all the underperformance was attributable to crypto and CFDs, which only those apps offered — [FCA Occasional Paper 66, 2025](https://www.fca.org.uk/publication/occasional-papers/op66-digital-engagement-practices-investment-outcomes.pdf)
- [GEN] [Primary abstract] Confetti and badges raised trading volume 5.17% on average. About 70% of the activity gap between gamified and plain platforms was self-selection, 30% the design. Lower-literacy users preferred the gamified version. Price-trend alerts helped people with accurate beliefs and reinforced mistakes in those with wrong ones — [Chapkovski, Khapko & Zoican, Management Science 2026](https://api.crossref.org/works/10.1287%2FMNSC.2022.02650)

**Mixed or positive in investing**
- [GEN, Canada] [Primary] The OSC/BIT leaderboard *reduced* trades by 14%, a result the authors called surprising — [OSC/BIT 2024](https://www.bi.team/wp-content/uploads/2024/10/Gamification-Revisited-Final-Report-V11-09.24.2024.docx.pdf). In the FCA test leaderboard users bought 6% more shares — [FCA 2024](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf)
- [GEN, Canada] [Primary, regulator summary] Pointed at *diversification*, scores, goals, badges and leaderboards improved it by 3.5-4.5% (4,000+ participants) — [OSC investor site](https://www.getsmarteraboutmoney.ca/learning-path/research-reports/can-gamification-help-investors/)

**India rules that shape prediction games, simulators and marketing (check with counsel)**
- [IN] [Law-firm analysis] The Online Gaming Act 2025 and its Rules took effect 1 May 2026. Games of skill *or* chance played for fees or "other stakes" with expected winnings are prohibited. Stakes can include tokens or credits bought with money. Social games must involve no stakes and no expectation of winnings; redeemable or transferable rewards count in classification — [Nishith Desai](https://www.nishithdesai.com/default.aspx?id=15586)
- [IN] [Secondary] Since 1 July 2026, SEBI requires a 30-day lag on *stock* price data used for education — [Outlook Business](https://www.outlookbusiness.com/amp/story/economy-and-policy/sebi-revises-norms-to-allow-30-day-lag-for-market-data-use-for-educational-purposes). Nothing read says this covers crypto prices.
- [IN] [Primary, self-regulatory] Crypto ads must carry the ASCI disclaimer "Crypto products and NFTs are unregulated and can be highly risky. There may be no regulatory recourse for any loss from such transactions": at least one-fifth of a static ad; at least 5 s on screen with voiceover in video; in the ad's dominant language. Ads must not show returns under 12 months, suggest crypto is so easy nobody need think twice, promise profits, feature minors with the product, or use the words "currency", "securities", "custodian" or "depositories" for such products — [ASCI guidelines via Khaitan](https://www.khaitanco.com/sites/default/files/2026-03/ASCI%27s%20Guidelines%20for%20Advertising%20of%20Virtual%20Digital%20Assets%20and%20Linked%20Services.pdf)

### Inferences
| Feature | Suggested call | Why |
|---|---|---|
| Lesson streak, one small lesson, with freezes | Use | Best-documented retention gain; the freeze softens breakage |
| Quizzes, mastery badges, progress path | Use | Fits learning evidence |
| Learning league | Opt-in, small groups | +17% time at Duolingo, but can demotivate the bottom |
| Simulator | Use; score risk control, journaling, diversification | Diversification trial positive; profit ranking invites risk |
| Prediction quiz | Free, no stake, no cash or token prize; show accuracy vs chance | Legal exposure and gambling resemblance |
| Points, confetti or alerts tied to trades | Do not use | 5-39% more trading in experiments |
| Top coins, copy trading, profit leaderboard | Do not use | Steers volume or raises risk |
| Push notifications | Few, about lessons not prices | +11% trades when price-led |

- Retention gains per feature are small (0.4-3%). Content quality and habit design matter more than any single mechanic.
- "Hooking" people with trade-linked rewards falls hardest on lower-literacy and younger users, the likely audience.

### Gaps
- No India-based randomised trial of gamification in crypto or trading education found.
- No study found showing that trading simulators improve real-money outcomes.
- The OSC's own 2022 PDF was blocked, so the 39% and 14% figures come from the OSC's investor-education page and the BIT report. The legal text of the Online Gaming Act was not read directly.

## 5. Documented Indian successes and what they did in design terms

### Takeaway
Zerodha Varsity is the closest model: free, no sign-up, bite-size, with light learning gamification. PhonePe and Groww show familiarity and reach; CRED shows bold brand advertising. Growth figures rarely isolate design. Dream11 is now a warning about building on paid prediction.

### Cited Findings
- **Zerodha Varsity** [Primary]: no sign-up, no paywall, no ads; mobile offers bite-size lessons with quizzes — [Varsity](http://zerodha.com/varsity/). The app uses short cards, three difficulty levels, quizzes, certification exams, text/audio/video choice, badges, and light/dark themes; rated 4.8 but from only 105 iOS ratings in India; listing shows English only — [App Store](https://apps.apple.com/in/app/varsity-by-zerodha/id1474610753). It passed 1 million Play Store downloads by Jan 2021 and then had streaks and points [Abstract/summary] — [YourStory](https://yourstory.com/2021/01/zerodha-varsity-stock-market-learning-app-robinhood-traders)
- **PhonePe** [Primary, company account]: the 2025 redesign kept frequent actions in familiar places, moved an enlarged QR scanner into thumb reach, and used onboarding animation and nudges to ease change. Trust was the stated constraint. 61 crore+ users and 34 crore+ daily transactions as of March 2025. No before/after design metrics given — [PhonePe Design](https://design.phonepe.com/stories/behind-phonepe-redesign)
- **Groww** [Secondary, citing annual report]: 21.6 million transacting users in FY26, 84% outside the top six cities; 64.7% of women on the platform are first-time investors — [Business Today](https://www.businesstoday.in/amp/personal-finance/investment/story/indias-investing-story-is-now-in-small-towns-84-of-groww-users-are-outside-top-6-cities-546340-2026-07-31). About 77.7% still active after three years [Abstract/summary, prospectus coverage] — [Inc42](https://inc42.com/?p=531785). Simple interface is often credited, but no causal evidence was found.
- **CRED** [Secondary]: IPL 2020 absurdist nostalgia-celebrity ads with one message ("Download Now"). Daily downloads rose more than 8x vs the 18 days before (App Annie); an investor said sign-ups rose 6-7x. It deliberately targeted affluent HD viewers — [afaqs](https://www.afaqs.com/news/brands-and-sports-marketing/case-study-on-creds-successful-growth-story-with-ipl-2020). Its custom NeoPOP design system was open-sourced — [CRED Design](https://cred.club/design) (page did not load; from search extract)
- **Google Pay** [Abstract/summary of Google help page]: chance-based scratch cards and a cricket game (Tez Shots); 41% of claimed cards revealed no reward — [Google Pay help](https://support.google.com/pay/india/answer/7580493)
- **Dream11** [Secondary]: most-recalled IPL 2021 advertiser, built around MS Dhoni — [Campaign India](https://www.campaignindia.in/article/ms-dhoni-and-ranveer-singh-dominate-ipl-ad-recall-iihb-study/469207). The 2025 ban on real-money games cost it about 95% of revenue [Abstract/summary] — [YourStory](https://yourstory.com/2025/08/dream11-loses-95-revenue-gaming-ban-wont-cut-jobs-winzo). It plans to relaunch in January 2027 as an AI sports platform moving away from gaming [Abstract/summary] — [YourStory](https://yourstory.com/2026/12/dream11-to-relaunch-as-ai-powered-sports-platform-in-january)

### Inferences
- **Website:** borrow CRED's boldness and single message, but not its exclusivity: CRED aimed at affluent card users, not beginners in small cities.
- **App:** borrow Varsity's short cards, audio option and no-sign-up start, and PhonePe's stable, thumb-reach layout.
- Varsity's English-only iOS listing suggests an opening for strong Hindi and regional-language lessons. Check competitors first.
- Scratch cards show familiarity with chance rewards, but the mechanic is gambling-like and a poor fit for crypto education.

### Gaps
- No published A/B results found linking visual design to growth at CRED, Groww, PhonePe or Zerodha.
- Current Varsity downloads and retention are not published in the sources found.
- CRED and Dream11 results are inseparable from very large advertising budgets.
