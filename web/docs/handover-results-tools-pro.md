# Results, Tools and PRO

Three pages, one idea each. English and Hinglish share the same code.

| Page | The idea | Files |
| --- | --- | --- |
| `/pro` | A gate made of golden candles. Swipe the card or scroll, and you walk in. Behind it every PRO feature is a room you can try. | `components/pro/`, `components/views/pro.tsx` |
| `/results` | A sea cut open from the side. The water line is zero. Wins stand on it, losses hang under it at the same scale. | `components/results/`, `ResultsView` in `components/views/signals.tsx` |
| `/tools` | Four instruments you take hold of: a wall that rushes at you, a chart line you pull, a balance, a stack of notes. | `components/tools/`, `components/views/tools.tsx` |

## How the 3D works

`components/scenes/use-scene.ts` loads a scene when it is near the screen, stops it when it is off the screen or the tab is hidden, and frees it afterwards. Without WebGL, or with 2 GB of memory or less, nothing is loaded and a flat drawing stays. Phones get fewer pieces and a lower resolution. With reduced motion one still picture is drawn.

Page styles live beside the components (`pro.css`, `results.css`, `tools.css`) and are imported by the view, so other pages do not load them. The class names are still global: look in `styles/globals.css` before adding one.

## Results

- The page never works out a final result. `replay.ts` works out the running one while a trade plays, from the logged events, and shows the official number at the end. Tested in `tests/results-replay.test.ts`.
- Losses must stay as bright as wins. The water in front of them is thin for that reason.
- No total is bigger than another, and the win rate is one plain number among eleven.
- "Try to cheat it" uses a made-up trade with the same split and fees as `server/signals/`. If those rules change, change `components/results/counting.tsx` too.

## Tools

- The formulas did not change. `lib/ui/money.ts` is untouched, and the sums in `calculators.tsx` are the same lines as before.
- Liquidation comes first now. A link with `?entry=&stop=` still fills the size tool, and the page goes straight to it.
- The road is true to scale: one percent of price is always the same length.
- New sums, only for drawing: the price where a trade starts to make money (entry plus or minus fees).
- On a touch screen a price line is held at its right end, so the page still scrolls over the chart.

## PRO

- No signal in the rooms is real. All prices, emails and journal trades are made up in the code and carry an example label.
- `CardFace` was taken out of `MemberCard`, which the homepage also uses. `MemberCard` looks and works as before.

## Weight and speed

Slow 4G, processor slowed 4 times, 412 wide, median of 3, old and new measured one after the other on a busy Mac. "Main content" is when the largest text or picture is on the screen.

| Page | Main content before | after | Weight before | after |
| --- | --- | --- | --- | --- |
| `/pro` | 2.1 s | 1.3 s | 771 KB | 995 KB |
| `/results` | 0.8 s | 0.7 s | 682 KB | 899 KB |
| `/tools` | 0.8 s | 0.8 s | 771 KB | 996 KB |

The extra weight is the 3D library. It loads after the fonts, only near the 3D picture, and not at all on weak devices.
On `/results` the headline has stand-in fonts of the same width (`results.css`). If the headline font changes, change their `size-adjust` too.
