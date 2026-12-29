# Results, Tools and PRO

Three pages, one idea each. English and Hinglish share the same code.

| Page | The idea | Files |
| --- | --- | --- |
| `/pro` | What you get, what stays free and "not on sale yet" stand on the first screen. Behind them a gate of golden candles: swipe the card or scroll, and you walk in. Behind it every PRO feature is a room you can try. | `components/pro/`, `components/views/pro.tsx` |
| `/results` | A bar chart with depth. The polished plane is zero. Wins stand on it, losses hang under it at the same scale, with a fine line for every 1%. Then one trade to replay, what the fee takes, and why so few trades prove nothing. | `components/results/`, `ResultsView` in `components/views/signals.tsx` |
| `/tools` | Four charts you take hold of: a liquidation heatmap that comes closer with more leverage, a stop line you pull, the result at every exit price, and the way from winnings to what is left after tax. Each answers in one sentence with rupees. | `components/tools/`, `components/views/tools.tsx` |

## How the 3D works

`components/scenes/use-scene.ts` loads a scene when it is near the screen, stops it when it is off the screen or the tab is hidden, and frees it afterwards. Without WebGL, or with 2 GB of memory or less, nothing is loaded and a flat drawing stays. Phones get fewer pieces and a lower resolution. With reduced motion one still picture is drawn.

Page styles live beside the components (`pro.css`, `results.css`, `tools.css`) and are imported by the view, so other pages do not load them. The class names are still global: look in `styles/globals.css` before adding one.

## Look

- Headlines use `components/scenes/poster.css`, a copy of the homepage lettering, because `styles/home.css` carries the whole homepage. Change both together.
- `components/scenes/terms.tsx` explains entry, stop, TP, long and short. Results and PRO share it.
- No toys: dark sections, fine lines, real chart forms. Money stacks, a balance, coins, a sea with blocks, a wall of lava and a theatre curtain were tried and taken out.

## Results

- `coin.tsx`: each line is a fair coin, tossed once for each finished trade. It is shown from 1 to 99 finished trades and holds the numbers of the page. From 100 on, the numbers stand alone.
- `fee-bite.tsx` uses the same 0.2% fee as the real results, on an example trade of ₹10,000.
- Without JavaScript the trades themselves are missing. Once `guest.ts` of the signals pages is merged, the list can be put into the page on the server.

- The page never works out a final result. `replay.ts` works out the running one while a trade plays, from the logged events, and shows the official number at the end. Tested in `tests/results-replay.test.ts`.
- Losses must stay as bright as wins. The plane is clear in front of them, and red gets more light than green, for that reason. The files are still called `sea*`.
- No total is bigger than another, and the win rate is one plain number among eleven.
- "Try to cheat it" uses a made-up trade with the same split and fees as `server/signals/`. If those rules change, change `components/results/counting.tsx` too.

## Tools

- The formulas did not change. `lib/ui/money.ts` is untouched, and the sums in `calculators.tsx` are the same lines as before.
- Liquidation comes first now. A link with `?entry=&stop=` still fills the size tool, and the page goes straight to it.
- The heatmap is a drawing, not market data. Only its distance means something.
- The road is true to scale: one percent of price is always the same length.
- New sums, only for drawing: the price where a trade starts to make money (entry plus or minus fees), and what is left after tax and losses (winnings minus both).
- On a touch screen a price line is held at its right end, so the page still scrolls over the chart.

## PRO

- No signal in the rooms is real. All prices, emails and journal trades are made up in the code and carry an example label.
- `CardFace` was taken out of `MemberCard`, which the homepage also uses. `MemberCard` looks and works as before.

## Weight and speed

Slow 4G, processor slowed 4 times, 412 wide, median of 3, old and new measured at different times on a busy Mac. "Main content" is when the largest text or picture is on the screen.

| Page | Main content before | after | Weight before | after |
| --- | --- | --- | --- | --- |
| `/pro` | 2.1 s | 0.8 s | 771 KB | 925 KB |
| `/results` | 0.8 s | 0.6 s | 682 KB | 922 KB |
| `/tools` | 0.8 s | 0.6 s | 771 KB | 926 KB |

The extra weight is the 3D library. It loads after the fonts, only near the 3D picture, and not at all on weak devices.
The stand-in fonts in `poster.css` are a little wider than the real one on purpose. If the headline font changes, measure again.
