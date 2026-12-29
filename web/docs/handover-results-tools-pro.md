# Results, Tools and PRO

Three pages, one idea each. English and Hinglish share the same code.

| Page | The idea | Files |
| --- | --- | --- |
| `/pro` | A page that stands still. The same signal locked and open on two sheets of dark glass, then three parts of PRO as large stills, who does not need it, one table, a few questions and the waitlist. | `components/pro/`, `components/views/pro.tsx` |
| `/results` | A bar chart with depth. The polished plane is zero. Wins stand on it, losses hang under it at the same scale, with a fine line for every 1%. Then three numbers (finished, won, lost), one trade to replay, what the fee takes, and why so few trades prove nothing. | `components/results/`, `ResultsView` in `components/views/signals.tsx` |
| `/tools` | One question, "What do you want to know?", four answers to pick, and one tool at a time: a liquidation heatmap that comes closer with more leverage, a stop line you pull, the result at every exit price, and the way from winnings to what is left after tax. Each answers in one sentence with rupees. | `components/tools/`, `components/views/tools.tsx` |

## How the 3D works

`components/scenes/use-scene.ts` loads a scene when it is near the screen, stops it when it is off the screen or the tab is hidden, and frees it afterwards. Without WebGL, or with 2 GB of memory or less, nothing is loaded and a flat drawing stays. Phones get fewer pieces and a lower resolution. With reduced motion one still picture is drawn.

Page styles live beside the components (`pro.css`, `results.css`, `tools.css`) and are imported by the view, so other pages do not load them. The class names are still global: look in `styles/globals.css` before adding one.

## Look

- Headlines use `components/scenes/poster.css`, a copy of the homepage lettering, because `styles/home.css` carries the whole homepage. Change both together.
- `components/scenes/terms.tsx` (`ChartKey`) explains the lines of a trade chart in their own colours, meaning first, trading word second. Results and PRO share it.
- `.more` in `poster.css` is the "one tap away" fold. It is a plain `details`, so it works without JavaScript.
- Words of our own instead of those in `content/`: the first lines of all three pages, the walk signs, and the PRO headlines for alerts, journal and weekly review. `content/` was not changed. `/journal` still shows the old journal headline.
- No toys: dark sections, fine lines, real chart forms. Money stacks, a balance, coins, a sea with blocks, a wall of lava and a theatre curtain were tried and taken out.

## Results

- `coin.tsx`: each line is a fair coin, tossed once for each finished trade. It is shown from 1 to 99 finished trades.
- `fee-bite.tsx` uses the same 0.2% fee as the real results, on an example trade of ₹10,000.
- Without JavaScript the trades themselves are missing. Once `guest.ts` of the signals pages is merged, the list can be put into the page on the server.

- The page never works out a final result. `replay.ts` works out the running one while a trade plays, from the logged events, and shows the official number at the end. Tested in `tests/results-replay.test.ts`.
- Losses must stay as bright as wins. The plane is clear in front of them, and red gets more light than green, for that reason. The files are still called `sea*`.
- Finished, won and lost stand first, always together, with the example label and "too few to judge anyone". Flat trades get a line when there are any. Win rate, averages and the sum are under "More numbers", none bigger than another.
- "Try to cheat it" uses a made-up trade with the same split and fees as `server/signals/`. If those rules change, change `components/results/counting.tsx` too.

## Tools

- The formulas did not change. `lib/ui/money.ts` is untouched, and the sums in `calculators.tsx` are the same lines as before.
- Liquidation is the tool that is open at first. `/tools#tax` and the other three names open theirs, and `?entry=&stop=` opens the size tool. Without JavaScript all four tools are on the page.
- "We assume" is always in sight and shows the current values of the fields under "More settings". Fees and TDS stay in the result.
- The heatmap is a drawing, not market data, and the page says so. The yellow signs are real, from our own study.
- The road is true to scale: one percent of price is always the same length.
- New sums, only for drawing: the price where a trade starts to make money (entry plus or minus fees), and what is left after tax and losses (winnings minus both).
- On a touch screen a price line is held at its right end, so the page still scrolls over the chart.

## PRO

- No animation, by the owner's decision of 30 December 2026: no canvas, no scroll scenes, no transitions. Only the price switch, the questions and the form answer to a tap. The candles behind the mouse are hidden on this page (`pro.css`). The menu bar belongs to the frame of the site and still slides.
- One material, `.pane`: dark glass with a gold edge. Each part uses it differently: two standing sheets, one long sheet, a slab from the side, a pile, a table column. "When you should not pay" has none on purpose.
- `components/pro/glass.tsx` draws the stills on the server. Signal, replay and journal trades are made up in the code and labelled. Of a PRO lesson only the public opening and titles are used.
- Questions that only the owner can answer (`[OWNER` in the copy) stand together as one honest line. As soon as the copy has answers, they show by themselves.
- `member-card.tsx` stays because the homepage uses it. `NotForPro` in `parts.tsx` is used there too.

## Weight and speed

Slow 4G, processor slowed 4 times, 412 wide, median of 3, old and new measured at different times on a busy Mac. "Main content" is when the largest text or picture is on the screen.

| Page | Main content before | after | Weight before | after |
| --- | --- | --- | --- | --- |
| `/pro` | 2.1 s | 0.5 s | 771 KB | 833 KB |
| `/results` | 0.8 s | 0.8 s | 682 KB | 925 KB |
| `/tools` | 0.8 s | 0.9 s | 771 KB | 929 KB |

On Results and Tools the extra weight is the 3D library. It loads after the fonts, only near the 3D picture, and not at all on weak devices.
The stand-in fonts in `poster.css` are a little wider than the real one on purpose. If the headline font changes, measure again. No paragraph on a first screen may cover more than the headline, or it counts as the main content and is late.
