# Paper trading handover

29 December 2026, branch `paper-trading`, on this Mac only. **Not pushed, not merged into `main`, not online.** Virtual money only: nothing here can reach an exchange account.

The screen was rebuilt on branch `claude/paper-trading-redesign-e2b196`, see "The screen" below. The engine, the API and the database are unchanged.

## Your decisions, most important first

1. **Price licence. This blocks going live.** No free exchange feed we found allows its prices on a site that sells something. Binance says so plainly: commercial display needs a paid licence, also for free or not yet launched products. Options:
   - **Ask Binance for a licence or written permission:** data.licensing@binance.com. Ask about live prices, charts, past candles, and practice trading, for a site with paid plans.
   - Ask another exchange for written consent. Contacts are in [live-prices.md](live-prices.md).
   - Go live with prices switched off: `NEXT_PUBLIC_PRICE_FEEDS=off`. The chart, and so most of paper trading, then has nothing to show.
   
   The same question covers the price history behind signals and results. I am not a lawyer: let one read the terms.
2. **Privacy policy.** Visitors' browsers connect to Binance, and to Bybit as backup, so those companies see visitors' network addresses. The policy must name them.
3. **Rules of the practice account.** I chose: 10,000 USDT to start, up to 20x, fees 0.05% (0.02% for limit orders and targets), and market orders fill 0.02% worse than the last price. All in `lib/paper/rules.ts`, and shown to people under "How this works".

## What works

| Item | Status |
|---|---|
| Live chart: 7 candle sizes, zoom, crosshair, volume, EMA, Bollinger, RSI | **Done** |
| 24 coins with search and live prices | **Done** |
| Market, limit and stop orders, long and short | **Done** |
| "Risk only 1%": sets the stop and works out the size | **Done** |
| Drag entry, stop and targets on the chart. Risk, reward and size follow | **Done** |
| Close a part, close all, move the stop, cancel, history, balance curve, statistics, start again | **Done** |
| Practise a signal. A locked one shows nothing: the server does not send its prices | **Done** |
| One tap to the journal | **Done** |
| Without an account: in the browser, same engine | **Done** |
| Guest trades into an account, once | **Done.** The server works every price out again |
| Data export and account deletion | **Done** |
| English and Hinglish, computer and phone | **Done** |
| Market replay for PRO | **Done**, see below |

## The screen

Fifth round. The very quiet screen of rounds three and four was "too simple to learn on", the first one "too clumsy". Now it is one normal trading desk with three areas, laid out and worded like the ones on real exchanges, so what people learn here carries over. There is no simple and full mode any more.

- **Top bar:** coin, last price, change in 24 hours, virtual balance, candle size, menu.
- **Chart.** The trade is a shape on it (`lib/paper/shape.ts`, drawn in `draw.ts`): red is what can be lost, green what can be made. The height is how far the price may go and the width the number of coins, so the area is the money before fees. The figures on it are after fees, in whole numbers. Entry, stop and target lines are pulled with mouse, finger or arrow keys.
- **Order ticket** (`ticket.tsx`), always beside the chart, on a phone a sheet over the lower half: Buy / Long or Sell / Short, Market or Limit, amount with 25, 50, 75 and 100%, stop loss, take profit, one sentence with both ends, one button. **Ticket and lines are the same thing** (`order.ts`): change one, the other moves. Choosing a side fills in a stop loss from the usual movement of the coin and a take profit at twice the risk.
- **Under the real word stands an everyday line,** with the person's own sum: "If the price falls to here, the trade closes and you lose about 33 USDT."
- **"I can lose"** fills in the amount and shows the sum in one line. If that needs more money than there is, it says so and takes what there is.
- **More** (closed) holds what the engine can do beyond that: leverage up to 20x with the liquidation price, Stop Market orders, up to three take profits, moving the stop along, the fee. **Order book, recent trades, funding, cross margin and reduce-only do not exist here**, so the screen does not pretend.
- **Below the chart** (`desk.tsx`): Positions, Open orders, History, Statistics. An empty tab says in one line what will appear there. Close, or close 25 or 50%.
- **Guide me** (`guide.tsx`): the first trade on the real screen in seven steps: direction, order type, amount, stop loss, take profit, place, position. One field is lit at a time, everything else is dimmed but works. It can be ended at any step and started again from the button or the menu.
- **After closing**, the first sentences say what was made or lost and why (`verdictOf`, `whyOf`), and the costs open on a tap (`costsOf`, all in `lib/paper/simple.ts`). The gap between buying and selling is worked out from the fill prices, so it says "about".
- **A closed trade plays again** (`film.tsx`): the smallest candles with which it fits on one screen, about four seconds, then the result. It starts by itself when one trade has ended and nobody is planning another one. Later it is in the history under "Watch it again". With reduced motion the finished picture shows at once.
- **Every figure on a line** of a running trade is the final result after fees, the same number as in the table (`ifStopped`, `atTargets`, `ifClosed`).
- **Keys** (`keys.ts`): L, S, Enter, Esc, 1 to 7, plus, minus and N. Never while typing. They are listed in the menu and can be switched off there.
- **Colours:** green and red only on candles, the shape and results. Gold is the one accent.
- **Computer:** the edges of the areas can be dragged or moved with the arrow keys (`cp.paper.layout3`). **Phone:** the page is exactly as high as the room between the two menu bars. Choices are remembered on the device (`cp.paper.view3`).
- **One order for live and replay:** `order.ts` holds the plan, `ticket.tsx` shows it, `lines.ts` draws it. `host.tsx` says whether the prices are live or from a past day. The guide is only on the live screen.
- **Below the screen** (`components/views/paper-trading.tsx`) a short text from the server says what paper trading is, for search engines and before the scripts have loaded.

## How a trade is decided

- **The server decides, not the browser.** For accounts, every price comes from the exchange's own past candles, down to the second. A changed price sent by a browser is ignored.
- **Nothing has to keep running.** When someone comes back after days, the missed candles are read and the trade is moved forward in the right order.
- **If one candle touches stop and target,** smaller candles are read. If even one second holds both, the stop counts, and the history says so.
- **After a price jump,** a stop fills at the price after the jump, not at the stop.
- **Vercel's free plan is enough** by design: short requests, no permanent connection. Not tried on Vercel.
- **The later mobile app can use the same API:** `lib/contracts/paper.ts` describes it.

## Measured

- First price: **0.67 to 0.77 s** after opening a connection. About **12 BTC updates a second**. Usual delay about **55 ms**, slowest 5% about 0.2 s. From this Mac in India, over 15 minutes.
- Connection cut: live again after about **2.3 s**. Binance blocked: on the backup after about **3 s**, and back by itself within 45 s.

## Checked

The first point is for the redesign. Test totals and the last build are in the commit message of the redesign's last commit.

- **The trading desk** (fifth round), in Chrome driven by a script, with mouse and with emulated touch: lines pulled, every ticket field typed, "I can lose" within and beyond the balance, no stop, a stop on the wrong side, Market, Limit and Stop Market, two take profits, 5x, a limit order placed and cancelled, a position with its stop moved, 25% closed, closed. The guide from the first step to the closed trade, also with the keyboard alone and reduced motion. Signed in and as a guest, the connection cut and back, Market replay to a stop on computer and phone. Widths 1440, 1280, 1024, 768, 390 and 360, and 200% zoom, English and Hinglish: no text under 13 px, nothing cut off.
- **Smooth:** with the processor slowed six times, pulling an edge and running prices stay at 60 frames a second in the finished build, slowest single frame 50 ms. Measured in the third round. In the fifth the Mac was in low power mode, which caps every page at 30; the desk kept up with that cap.
- **The shape** (second round): edges pulled with mouse, arrow keys and emulated touch, in live and replay; the panel, the shape and the placed trade show the same figures. A trade planned and placed with keys alone, `L` then `Enter`. Keys do nothing while typing or when switched off. The replayed trade after closing by hand and after a stop, live, in Market replay and with reduced motion. `tests/paper-shape.test.ts` checks the areas against the engine's own results.
- **By hand in a real browser**, as a guest and signed in, English and Hinglish: placed, stop and target dragged, partly closed, closed, two trades closed at once, limit and stop orders placed and cancelled, reset, guest trades brought along, a signal practised (finished, locked, and active with PRO), added to the journal (first two rounds). Market replay up to a stop at exactly −100.00.
- **Sizes:** 1440, 1280, 1024, 768, 390 and 360 wide, and 1440 at 200% zoom: nothing cut off, no sideways scrolling, no text under 13 px.
- **Keyboard only and reduced motion:** a trade placed and half closed, the panels made larger. 19 Tabs from the top of the page to Up.
- **Connection cut in the browser:** the page says the prices are old, closing changes nothing and says so, and it recovers by itself.
- **Slow candles:** a stop chosen before the candles arrive says it is not final, and moves to the usual distance when they do.
- **Engine and rules** (long and short, every order type, liquidation, jumps, a candle that hits both levels, a site closed for days, double taps, two tabs): automated tests, unchanged by the redesign. `tests/paper-simple.test.ts` checks every figure of the ticket against the engine.

One test of the journal limit (`tests/pro.test.ts`, not paper trading) failed once in 8 full runs, and I do not know why. Backend has been told.

## Not checked

- A real phone or a finger. The phone layout ran in a phone-sized window with a mouse and emulated touch.
- Safari, Firefox and screen readers.
- Turning off the network of the whole computer: only the browser was cut off.
- Other Indian networks, slow mobile data, and many visitors at once.
- By hand: a liquidation, a target hit on the live screen, and pinch zoom. The first two are covered by tests only.
- Vercel.

## Market replay (PRO)

`/paper-trading/replay`. Pick one of the 24 coins and any finished day since shortly after it started trading. The two days before are on the chart. Then candles come one at a time, by hand or at 1, 2 or 4 a second.

- **PRO is checked on the server.** `GET /api/paper/replay` sends the candles only to PRO. Without PRO it answers 403, to a visitor 401, both without any candles.
- **Later candles are not in the browser.** It first gets only the two days before. Each next candle is asked for when the person steps or plays (`after` and `until` in the address). Somebody with PRO could still ask our server for a later moment by hand, or look the day up at an exchange: it is a past day. There is no ranking or prize to win.
- **If a candle does not arrive**, playing stops, a message says so, and the same candle can be asked for again.
- **Assistant button:** on this page and on live paper trading it steps aside for the order panel, the sheet, the Long and Short buttons and the replay controls.
- **Same engine and same order panel** as live, so fees, stops and targets behave the same. One difference: the smallest candle is one minute, not one second. If one minute touches stop and target, the stop counts.
- **Playing stops by itself** when something happens to a trade. At the end of the day everything still open closes, and the result stands beside what the coin did.
- **Nothing is saved on the server.** The day lives in that browser tab (`cp.paper.replay`), survives a reload, and is removed on signing out. It does not touch the practice account or the journal.
- **The price licence question above covers it too:** these are Binance's past candles.

Checked by hand at 1280 in English and 390 in Hinglish: visitor, free member and PRO; a target hit whose minute and high match Binance's own answer; a short stopped out at 100.00 with 1% risk; dragging, closing half, reload, end of the day, play again, leaving, signing out. Not checked: a real phone, Safari, screen readers.

## Beside TradingGain

Their public page shows paper trading as one still card: a coin, a drawn line and a result. Their app itself was not opened. Compared at 1280 and 390 wide.

| Part | What ours does that theirs does not |
|---|---|
| Paper trading itself | Works in the browser at once, with no download or account |
| Chart | Real live candles that you can move, zoom and read |
| Stop and targets | You drag them, and see at once what the trade can cost |
| Size | One tap limits the risk to 1%. Theirs leads with "up to 125x"; ours stops at 20x |
| Liquidation | Drawn on the chart before you open the trade, not only listed after |
| Result | Marked from stop to target, so you see where the price stands |
| Price status | Says when prices are old, and which exchange they come from |
| Text | Main text 16 px and up, bright enough to read |

Still missing beside them: a small working preview on our homepage. That is Frontend's part.

## For the other sessions

- **Open with a coin:** `/paper-trading?symbol=BTCUSDT`. **With a signal:** `/paper-trading?signal=<id>`.
- **Filled in**, for the assistant, lessons and patterns: `paperLink(locale, draft)` in `lib/paper/link.ts` takes the assistant's `paperDraft` as it is. Nothing is placed until the person presses the button.
- **Live prices anywhere:** `useLivePrice` and `useLiveState`, see [live-prices.md](live-prices.md).
- **Market replay** is switched on in `lib/ui/ready.ts`, so the PRO page now mentions it.
- Shared files I changed: `lib/ui/ready.ts`, `tests/doors.ts` (the new route), `db/schema.ts`, `lib/contracts/index.ts`, `lib/contracts/api.ts`, `server/account/export.ts`, `server/security-headers.ts`, `lib/ui/store.ts` (one `export`), `docs/data-map.md`.
- Shared files the redesign changed: `lib/live-prices/feeds.ts` and `index.ts` (`loadFirstPrices`: one request gives every coin a first price), `lib/ui/store.ts` (`OPEN_ASSISTANT`) and `components/assistant/assistant.tsx`, which opens on that event from the menu of paper trading and sets `data-assistant` on the page while it is available.
- New tables: `paper_accounts`, `paper_trades`, `paper_fills`. Run `npm run db:migrate` once.
