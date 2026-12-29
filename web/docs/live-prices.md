# Live prices

**Decide the licence before the site goes live.** Every free exchange feed we found is for personal or non-commercial use, or needs written consent before prices are shown to visitors. This site sells a PRO plan, so it counts as commercial. The feeds are in use on this Mac for building and testing only.

Checked on 29 December 2026. This is a developer's reading, not legal advice.

## What we chose

| | Feed | Used for |
|---|---|---|
| Main | Binance spot: `data-stream.binance.vision`, then `stream.binance.com` | Chart, coin list, and **every order fill** |
| Backup | Bybit spot: `stream.bybit.com` | Chart and list only, while Binance cannot be reached |

No account, key or payment. The browser connects directly, so prices take the shortest path and our server needs no permanent connection. That is why it also fits Vercel's free plan.

The other way is to send every price through our own server. That costs money for a server that never sleeps, adds delay, and does **not** solve the licence: we would still be showing the exchange's prices.

## Licences: what each exchange says

| Source | Showing prices to visitors of a commercial site | Where it says so |
|---|---|---|
| Binance | **No, without a licence.** Market data is for non-commercial use, with credit. Commercial use is left out (3.4). The name "Binance" may not be used to market apps or signals (8.3). Contact: data.licensing@binance.com | [API Market Data Terms, 4 Dec 2026](https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf), [FAQ](https://github.com/binance/binance-public-data/blob/master/FAQ.md) questions 5, 7, 15 and 18 |
| Bybit | **Assume no.** I could not open the terms themselves. Other sites report personal use only, and written consent | Not confirmed |
| Coinbase | No, without written consent. marketdata@coinbase.com | [Market data terms](https://www.coinbase.com/legal/market_data) |
| OKX | No, without written consent (9.3, 9.4) | [API agreement](https://www.okx.com/help/okx-api-agreement) |
| Kraken | Commercial use needs permission first. marketdata@kraken.com | [API guide](https://docs-legacy.kraken.com/api/docs/guides/global-intro/) |
| Gate, Bitget, Gemini, CoinDCX, Delta Exchange | Consent needed, or not allowed. For Gate and Bitget I only saw summaries | |
| Hyperliquid | Terms not found | |
| CoinGecko, CoinMarketCap, Pyth, Coinranking | Free plans need a key, are slower than live, or limit commercial use | Their pricing pages |

The Binance FAQ also says that practice trading is not automatically allowed, that a free or not yet launched product can still be commercial, and that there is no cheaper licence for start-ups.

**Until this is solved, one setting turns the feeds off:** build with `NEXT_PUBLIC_PRICE_FEEDS=off`. The chart then says that live prices are off. `NEXT_PUBLIC_PRICE_FEEDS=bybit` or another order also works. It is read when the site is built.

The server's own price history (signals, results, pattern tests, paper fills) comes from Binance too. The same question applies there.

## What we measured

From this Mac in India, on home internet, 15 minutes, all at the same time, on 29 December 2026. Delay is the exchange's time stamp against this Mac's clock, so a clock that is slightly wrong moves every number.

| Feed | Connect | First price, middle of 5 tries | BTC updates a second | BTC delay, usual / slowest 5% | Longest silence | Drops |
|---|---|---|---|---|---|---|
| **Binance, data address** | 0.48 s | 0.77 s | **11.9** | 55 / 192 ms | 1.9 s | 0 |
| **Binance, main address** | 0.37 s | 0.67 s | **11.9** | 53 / 205 ms | 1.9 s | 0 |
| **Bybit** | 0.39 s | 1.16 s | 5.1 | 53 / 70 ms | 6.6 s | 0 |
| OKX | 0.53 s | 1.10 s | 3.3 | 53 / 64 ms | 4.5 s | 0 |
| Coinbase | 0.90 s | 1.65 s | 9.1 | 119 / 267 ms | 2.1 s | 0 |
| Kraken | 0.53 s | 1.04 s | 0.7 | 103 / 234 ms | 7.8 s | 0 |
| Gate | 0.49 s | 0.74 s | 3.7 | 60 / 269 ms | 7.0 s | 0 |
| Bitget | 0.39 s | 1.20 s | 3.0 | 62 / 116 ms | 7.4 s | **6** |
| Hyperliquid | 0.25 s | 0.38 s | 1.6 | 339 / 550 ms | 3.6 s | 0 |
| Crypto.com | 0.50 s | 0.66 s | 0.3 | 81 ms / not reliable | 25.5 s | 0 |

- All ten could be reached from India on this connection. Other Indian networks can block some of them: not tested.
- All 24 of our coins are on Binance and Bybit. Coinbase has 11 of them against USDT.
- 15 minutes is short. It does not show how often a feed drops in a week.

Measure again: `node scripts/live-prices/measure.mjs`.

## How it behaves

- **One connection for the whole page**, however many parts ask for prices. Only coins on the screen are followed.
- **It says what it is:** Live, Reconnecting (prices turn grey), or Paused. A price is never called live when the line is silent: BTC is always followed, and 8 seconds without a message counts as broken.
- **It comes back by itself:** waits a little longer after each failure, tries the next address after two, then the backup. On the backup it checks the main feed every 45 seconds, and returns once a price has arrived.
- **It fills the gap:** after a break, missed candles are fetched. One candle never mixes two exchanges.
- **A hidden tab closes the connection** after a minute, and opens it again when you return.

Watched in a real browser on the production build:

| What I did | What happened |
|---|---|
| Cut the live connection | "Reconnecting. Prices are old", then live again on Binance about 2.3 s later |
| Blocked both Binance addresses | Live on Bybit about 3 s later, with a clear note |
| Placed an order during that | Filled at Binance's price, not Bybit's |
| Unblocked Binance | Back on Binance by itself, within 45 s |

The cut and the block were made inside the page. I did not switch off the Mac's network.

## Limits to know

- Binance: 300 new connections in 5 minutes from one network address, 1,024 prices per connection, and each connection ends after 24 hours. Visitors use their own address, so the site cannot run into this as it grows. Many people behind one mobile network address could.
- Bybit: 500 new connections in 5 minutes, and a small message every 20 seconds, which we send.

## Using it elsewhere on the site

```tsx
import { useLivePrice, useLiveState } from "@/lib/live-prices";

const price = useLivePrice("BTCUSDT"); // null until the first price
const { status } = useLiveState();     // only call the price live when this is "live"
```

The coin strip and signal cards can use this and share the same connection. Allowed addresses are in `lib/live-prices/addresses.ts`. The security policy reads them from there and opens nothing else.
