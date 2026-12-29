# Internal link map

Made by `node content/link-map.mjs` from the English pages. Do not edit by hand.

**Shape:** Home > Academy > Patterns, Glossary or Guides > page > related pages. Signals link into the academy with `signalLinks()`.

- `relatedLinks()` in `lib/seo/links.ts` shows a page's own choices first, then pages that point back to it.
- `node content/check.mjs` fails on a broken link, a link that leaves its language, or a page nothing points to.

## The course and what it connects to

| Lesson | Patterns | Glossary |
|---|---|---|
| 1. what-is-crypto-trading | none | long-and-short, market-cap, order-book, spot-trading |
| 2. coins-tokens-and-stablecoins | none | liquidity, market-cap, stablecoin-usdt |
| 3. exchanges-wallets-and-keys | none | private-key-and-seed-phrase |
| 4. orders-and-costs | none | bid-ask-spread, market-order-vs-limit-order, slippage, stop-loss, tds-on-crypto |
| 5. money-rules-first | none | drawdown |
| 6. set-up-your-chart | none | candlestick, moving-average, timeframe, volume |
| 7. reading-candles | doji, hammer | candle-body-and-wick, candlestick |
| 8. candlestick-patterns | bullish-engulfing, bullish-harami, bullish-marubozu, doji, hammer, hanging-man, inverted-hammer, morning-star, shooting-star, spinning-top | candlestick |
| 9. timeframes | bearish-engulfing, dragonfly-doji, rounding-bottom | break-of-structure, timeframe, top-down-analysis |
| 10. volume | bull-flag | breakout, slippage, volume, volume-spike, vwap |
| 11. support-and-resistance | bearish-marubozu, bullish-engulfing, descending-triangle, double-bottom, double-top, hammer, rectangle, shooting-star | atr, confluence, fibonacci-retracement, resistance-level, risk-reward-ratio, role-reversal, support-level, top-down-analysis |
| 12. trends | bear-flag, bearish-harami, hanging-man | bull-and-bear-market, higher-high-and-higher-low, lower-high-and-lower-low, moving-average, pullback, sideways-market, top-down-analysis, trendline, uptrend-and-downtrend |
| 13. trendlines | ascending-triangle, falling-wedge, rising-wedge | trendline |
| 14. market-structure | evening-star, head-and-shoulders, symmetrical-triangle | break-of-structure, change-of-character, higher-high-and-higher-low, lower-high-and-lower-low, swing-high-and-swing-low |
| 15. moving-averages | none | moving-average, pullback, sideways-market, uptrend-and-downtrend |
| 16. entries-stops-targets | bearish-marubozu, bullish-pennant, piercing-line, spinning-top | breakeven-stop, confluence, entry, fibonacci-retracement, market-order-vs-limit-order, risk-reward-ratio, stop-loss, take-profit, win-rate |
| 17. risk-and-position-size | doji, hammer, three-white-soldiers | atr, drawdown, leverage, position-size, stop-loss, volatility |
| 18. leverage-and-liquidation | bearish-engulfing | funding-rate, leverage, liquidation, margin, perpetual-futures |
| 19. trading-psychology | double-top, evening-star | bull-and-bear-market, drawdown |
| 20. follow-a-signal | none | breakeven-stop, position-size, risk-reward-ratio |
| 21. chart-patterns | bear-flag, bull-flag, bullish-pennant, cup-and-handle, dark-cloud-cover, double-bottom, head-and-shoulders, rectangle, symmetrical-triangle | none |
| 22. breakouts-and-retests | ascending-triangle, bullish-marubozu, rectangle, symmetrical-triangle | breakout, fake-breakout, retest |
| 23. indicators | none | atr, bollinger-bands, divergence, fibonacci-retracement, macd, moving-average, overbought-and-oversold, rsi |
| 24. liquidity | broadening-formation, double-bottom, tweezer-top | atr, equal-highs-and-lows, liquidity, liquidity-sweep, stop-loss, swing-high-and-swing-low |
| 25. order-blocks | none | break-of-structure, order-block, smart-money-concepts, swing-high-and-swing-low |
| 26. fair-value-gaps | none | fair-value-gap, smart-money-concepts |
| 27. bitcoin-and-altcoins | none | drawdown, market-cap, position-size |
| 28. news-and-big-moves | none | atr, slippage, volatility, volume-spike |
| 29. backtest-and-practice | bullish-engulfing | backtesting, win-rate |
| 30. keep-a-journal | none | risk-reward-ratio, win-rate |
| 31. trading-plan | gravestone-doji, symmetrical-triangle, tweezer-top | confluence, liquidation, position-size |
| 32. thirty-day-practice | none | none |

## Every page

| Page | Links out | Links in |
|---|---|---|
| glossary/atr | 5 | 50 |
| glossary/backtesting | 5 | 10 |
| glossary/bid-ask-spread | 4 | 5 |
| glossary/bollinger-bands | 5 | 5 |
| glossary/break-of-structure | 6 | 7 |
| glossary/breakeven-stop | 6 | 6 |
| glossary/breakout | 8 | 13 |
| glossary/bull-and-bear-market | 6 | 1 |
| glossary/candle-body-and-wick | 5 | 2 |
| glossary/candlestick | 6 | 4 |
| glossary/change-of-character | 5 | 7 |
| glossary/confluence | 6 | 7 |
| glossary/divergence | 5 | 4 |
| glossary/drawdown | 5 | 7 |
| glossary/entry | 5 | 2 |
| glossary/equal-highs-and-lows | 5 | 4 |
| glossary/fair-value-gap | 5 | 3 |
| glossary/fake-breakout | 5 | 9 |
| glossary/fibonacci-retracement | 5 | 1 |
| glossary/funding-rate | 5 | 8 |
| glossary/higher-high-and-higher-low | 6 | 8 |
| glossary/leverage | 6 | 10 |
| glossary/liquidation | 6 | 10 |
| glossary/liquidity | 5 | 8 |
| glossary/liquidity-sweep | 5 | 9 |
| glossary/long-and-short | 5 | 9 |
| glossary/lower-high-and-lower-low | 5 | 4 |
| glossary/macd | 6 | 4 |
| glossary/margin | 5 | 4 |
| glossary/market-cap | 5 | 4 |
| glossary/market-order-vs-limit-order | 5 | 6 |
| glossary/moving-average | 5 | 10 |
| glossary/open-interest | 5 | 2 |
| glossary/order-block | 5 | 3 |
| glossary/order-book | 5 | 4 |
| glossary/overbought-and-oversold | 5 | 3 |
| glossary/perpetual-futures | 6 | 8 |
| glossary/position-size | 5 | 12 |
| glossary/private-key-and-seed-phrase | 4 | 5 |
| glossary/pullback | 6 | 7 |
| glossary/resistance-level | 5 | 11 |
| glossary/retest | 5 | 12 |
| glossary/risk-reward-ratio | 6 | 10 |
| glossary/role-reversal | 5 | 4 |
| glossary/rsi | 5 | 4 |
| glossary/sideways-market | 6 | 9 |
| glossary/slippage | 6 | 15 |
| glossary/smart-money-concepts | 5 | 5 |
| glossary/spot-trading | 8 | 4 |
| glossary/stablecoin-usdt | 4 | 4 |
| glossary/stop-loss | 6 | 19 |
| glossary/support-level | 5 | 12 |
| glossary/swing-high-and-swing-low | 5 | 9 |
| glossary/take-profit | 6 | 8 |
| glossary/tds-on-crypto | 4 | 3 |
| glossary/timeframe | 5 | 5 |
| glossary/top-down-analysis | 5 | 3 |
| glossary/trailing-stop | 6 | 5 |
| glossary/trendline | 5 | 2 |
| glossary/uptrend-and-downtrend | 5 | 8 |
| glossary/volatility | 5 | 8 |
| glossary/volume | 6 | 7 |
| glossary/volume-spike | 6 | 3 |
| glossary/vwap | 5 | 1 |
| glossary/win-rate | 5 | 15 |
| guides/start-crypto-trading-india | 13 | 4 |
| guides/how-to-read-a-signal | 6 | 6 |
| guides/managing-an-open-trade | 5 | 8 |
| guides/candlestick-cheat-sheet | 26 | 4 |
| guides/chart-pattern-cheat-sheet | 27 | 4 |
| guides/we-tested-45-patterns | 49 | 27 |
| guides/how-we-test-patterns | 5 | 19 |
| guides/day-trading-vs-swing-trading | 5 | 5 |
| guides/trade-with-a-day-job | 4 | 4 |
| guides/altcoin-checklist | 5 | 5 |
| guides/trading-costs | 6 | 13 |
| guides/when-not-to-trade | 5 | 11 |
| guides/trading-journal | 6 | 12 |
| guides/beginner-mistakes | 9 | 7 |
| guides/choosing-a-crypto-exchange | 6 | 12 |
| guides/crypto-tax-india | 5 | 15 |
| lessons/what-is-crypto-trading | 8 | 1 |
| lessons/coins-tokens-and-stablecoins | 8 | 1 |
| lessons/exchanges-wallets-and-keys | 6 | 2 |
| lessons/orders-and-costs | 7 | 3 |
| lessons/money-rules-first | 7 | 1 |
| lessons/set-up-your-chart | 7 | 1 |
| lessons/reading-candles | 5 | 4 |
| lessons/candlestick-patterns | 12 | 9 |
| lessons/timeframes | 5 | 12 |
| lessons/volume | 7 | 7 |
| lessons/support-and-resistance | 7 | 19 |
| lessons/trends | 6 | 17 |
| lessons/trendlines | 5 | 4 |
| lessons/market-structure | 7 | 8 |
| lessons/moving-averages | 8 | 2 |
| lessons/entries-stops-targets | 9 | 16 |
| lessons/risk-and-position-size | 7 | 18 |
| lessons/leverage-and-liquidation | 8 | 12 |
| lessons/trading-psychology | 6 | 12 |
| lessons/follow-a-signal | 10 | 1 |
| lessons/chart-patterns | 11 | 5 |
| lessons/breakouts-and-retests | 7 | 11 |
| lessons/indicators | 9 | 11 |
| lessons/liquidity | 8 | 8 |
| lessons/order-blocks | 6 | 4 |
| lessons/fair-value-gaps | 6 | 2 |
| lessons/bitcoin-and-altcoins | 6 | 3 |
| lessons/news-and-big-moves | 8 | 1 |
| lessons/backtest-and-practice | 7 | 5 |
| lessons/keep-a-journal | 6 | 2 |
| lessons/trading-plan | 7 | 12 |
| lessons/thirty-day-practice | 6 | 1 |
| pages/how-to-use | 5 | 3 |
| pages/about | 3 | 1 |
| pages/faq | 8 | 0 |
| pages/risk | 6 | 1 |
| pages/privacy | 3 | 0 |
| patterns/hammer | 9 | 12 |
| patterns/inverted-hammer | 6 | 3 |
| patterns/hanging-man | 8 | 5 |
| patterns/shooting-star | 6 | 8 |
| patterns/doji | 8 | 10 |
| patterns/dragonfly-doji | 8 | 4 |
| patterns/gravestone-doji | 6 | 4 |
| patterns/long-legged-doji | 7 | 4 |
| patterns/spinning-top | 8 | 6 |
| patterns/bullish-marubozu | 7 | 6 |
| patterns/bearish-marubozu | 8 | 4 |
| patterns/bullish-engulfing | 8 | 7 |
| patterns/bearish-engulfing | 8 | 6 |
| patterns/bullish-harami | 8 | 6 |
| patterns/bearish-harami | 7 | 3 |
| patterns/piercing-line | 7 | 4 |
| patterns/dark-cloud-cover | 7 | 5 |
| patterns/tweezer-bottom | 7 | 4 |
| patterns/tweezer-top | 8 | 3 |
| patterns/morning-star | 7 | 6 |
| patterns/evening-star | 8 | 8 |
| patterns/three-white-soldiers | 7 | 5 |
| patterns/three-black-crows | 8 | 4 |
| patterns/bull-flag | 8 | 9 |
| patterns/bear-flag | 9 | 6 |
| patterns/bullish-pennant | 8 | 6 |
| patterns/bearish-pennant | 7 | 4 |
| patterns/ascending-triangle | 8 | 7 |
| patterns/descending-triangle | 6 | 4 |
| patterns/symmetrical-triangle | 7 | 10 |
| patterns/falling-wedge | 7 | 3 |
| patterns/rising-wedge | 9 | 5 |
| patterns/rectangle | 6 | 9 |
| patterns/double-bottom | 9 | 11 |
| patterns/double-top | 6 | 10 |
| patterns/triple-bottom | 6 | 5 |
| patterns/triple-top | 7 | 4 |
| patterns/head-and-shoulders | 7 | 5 |
| patterns/inverse-head-and-shoulders | 7 | 3 |
| patterns/cup-and-handle | 6 | 5 |
| patterns/inverse-cup-and-handle | 6 | 3 |
| patterns/rounding-bottom | 6 | 4 |
| patterns/rounding-top | 7 | 4 |
| patterns/broadening-formation | 7 | 3 |
| patterns/diamond-top | 6 | 3 |
| safety/fake-signal-groups | 5 | 14 |
| safety/check-a-crypto-app | 5 | 8 |
| safety/what-to-do-if-cheated | 5 | 7 |
