# Internal link map

Every page chooses its links in the `related` line of its frontmatter and in its text. The same map applies to both languages.
`relatedLinks()` in `lib/seo/links.ts` also shows links in the other direction, so links work both ways.
`node content/check.mjs` fails if a link is broken, leaves its language, or if a page has nothing pointing to it.

**Shape:** Home > list page > page > related pages. Every page should be at most three clicks from Home.

| Lesson topic | Patterns to study with it | Glossary |
|---|---|---|
| 1. reading-candles | doji, hammer, shooting-star | a-z |
| 2. support-and-resistance | double-bottom, double-top, shooting-star | atr, breakout, risk-reward-ratio |
| 3. trends | evening-star, hammer, hanging-man | a-z, backtesting |
| 4. market-structure | double-top, head-and-shoulders, symmetrical-triangle | breakout |
| 5. timeframes | bearish-engulfing, evening-star | slippage |
| 6. volume | bull-flag | a-z, breakout, market-order-vs-limit-order, slippage |
| 7. risk-and-position-size | bullish-engulfing, doji, hammer, three-white-soldiers | a-z, atr, leverage, risk-reward-ratio, stop-loss |
| 8. leverage-and-liquidation | bearish-engulfing | funding-rate, leverage, liquidation, perpetual-futures |
| 9. trading-plan | symmetrical-triangle | liquidation, market-order-vs-limit-order, stop-loss |
| 10. trading-psychology | double-top, evening-star | a-z, stop-loss |

## Every page

| Page | Links to (`related`) | Pages that link to it |
|---|---|---|
| lessons/leverage-and-liquidation | glossary/leverage, glossary/liquidation, glossary/perpetual-futures, glossary/funding-rate, lessons/risk-and-position-size | 8 |
| lessons/market-structure | lessons/trends, patterns/head-and-shoulders, patterns/symmetrical-triangle, glossary/breakout, lessons/support-and-resistance | 4 |
| lessons/reading-candles | patterns/doji, patterns/hammer, lessons/timeframes, lessons/support-and-resistance, glossary/a-z | 6 |
| lessons/risk-and-position-size | lessons/leverage-and-liquidation, glossary/stop-loss, glossary/risk-reward-ratio, patterns/hammer, lessons/trading-plan | 12 |
| lessons/support-and-resistance | patterns/double-bottom, patterns/double-top, glossary/breakout, lessons/trends, glossary/atr | 7 |
| lessons/timeframes | lessons/trends, lessons/reading-candles, glossary/slippage, guides/beginner-mistakes, lessons/trading-plan | 7 |
| lessons/trading-plan | guides/trading-journal, lessons/risk-and-position-size, lessons/trading-psychology, glossary/stop-loss, guides/how-to-read-a-signal | 9 |
| lessons/trading-psychology | lessons/trading-plan, guides/trading-journal, guides/beginner-mistakes, patterns/evening-star, safety/fake-signal-groups | 9 |
| lessons/trends | lessons/market-structure, lessons/timeframes, patterns/hammer, patterns/hanging-man, glossary/backtesting | 8 |
| lessons/volume | glossary/slippage, glossary/market-order-vs-limit-order, patterns/bull-flag, glossary/breakout, lessons/trading-plan | 6 |
| patterns/ascending-triangle | patterns/symmetrical-triangle, patterns/double-bottom, glossary/win-rate, glossary/risk-reward-ratio, glossary/breakout | 6 |
| patterns/bearish-engulfing | patterns/bullish-engulfing, patterns/evening-star, lessons/leverage-and-liquidation, glossary/perpetual-futures, glossary/funding-rate | 3 |
| patterns/bull-flag | patterns/ascending-triangle, patterns/symmetrical-triangle, glossary/breakout, lessons/volume, glossary/risk-reward-ratio | 7 |
| patterns/bullish-engulfing | patterns/bearish-engulfing, patterns/three-white-soldiers, glossary/slippage, lessons/risk-and-position-size, guides/we-tested-15-patterns | 3 |
| patterns/doji | patterns/morning-star, patterns/hammer, glossary/market-order-vs-limit-order, lessons/reading-candles, guides/beginner-mistakes | 5 |
| patterns/double-bottom | patterns/double-top, patterns/ascending-triangle, lessons/support-and-resistance, glossary/breakout, glossary/risk-reward-ratio | 5 |
| patterns/double-top | patterns/double-bottom, patterns/head-and-shoulders, lessons/market-structure, glossary/breakout, glossary/stop-loss | 4 |
| patterns/evening-star | patterns/morning-star, patterns/shooting-star, patterns/bearish-engulfing, lessons/trading-psychology, lessons/timeframes | 5 |
| patterns/hammer | patterns/hanging-man, patterns/morning-star, lessons/reading-candles, lessons/trends, glossary/stop-loss | 7 |
| patterns/hanging-man | patterns/hammer, patterns/shooting-star, lessons/trends, glossary/win-rate, guides/beginner-mistakes | 4 |
| patterns/head-and-shoulders | patterns/double-top, lessons/market-structure, glossary/breakout, guides/beginner-mistakes, guides/we-tested-15-patterns | 3 |
| patterns/morning-star | patterns/evening-star, patterns/doji, glossary/win-rate, glossary/backtesting, guides/we-tested-15-patterns | 4 |
| patterns/shooting-star | patterns/hanging-man, patterns/evening-star, glossary/backtesting, lessons/support-and-resistance, lessons/reading-candles | 4 |
| patterns/symmetrical-triangle | patterns/ascending-triangle, patterns/bull-flag, glossary/breakout, lessons/market-structure, lessons/trading-plan | 5 |
| patterns/three-white-soldiers | patterns/bullish-engulfing, patterns/bull-flag, lessons/risk-and-position-size, glossary/backtesting, glossary/risk-reward-ratio | 3 |
| guides/beginner-mistakes | lessons/risk-and-position-size, lessons/trading-psychology, guides/trading-journal, lessons/timeframes, safety/fake-signal-groups | 8 |
| guides/choosing-a-crypto-exchange | safety/check-a-crypto-app, glossary/private-key-and-seed-phrase, glossary/slippage, guides/crypto-tax-india, safety/what-to-do-if-cheated | 6 |
| guides/crypto-tax-india | glossary/tds-on-crypto, glossary/perpetual-futures, guides/trading-journal, guides/choosing-a-crypto-exchange, glossary/stablecoin-usdt | 8 |
| guides/how-to-read-a-signal | safety/fake-signal-groups, glossary/risk-reward-ratio, glossary/win-rate, lessons/risk-and-position-size, glossary/stop-loss | 4 |
| guides/trading-journal | lessons/trading-plan, lessons/trading-psychology, glossary/win-rate, guides/crypto-tax-india, guides/beginner-mistakes | 6 |
| guides/we-tested-15-patterns | patterns/morning-star, patterns/double-bottom, patterns/doji, glossary/backtesting, glossary/win-rate | 11 |
| glossary/a-z | lessons/reading-candles, glossary/stop-loss, glossary/leverage, glossary/win-rate, guides/beginner-mistakes | 1 |
| glossary/atr | glossary/stop-loss, lessons/support-and-resistance, lessons/risk-and-position-size, guides/we-tested-15-patterns | 20 |
| glossary/backtesting | guides/we-tested-15-patterns, patterns/shooting-star, glossary/win-rate, lessons/trends | 8 |
| glossary/breakout | patterns/double-bottom, patterns/ascending-triangle, patterns/symmetrical-triangle, lessons/support-and-resistance, lessons/volume | 10 |
| glossary/funding-rate | glossary/perpetual-futures, glossary/leverage, glossary/liquidation, lessons/leverage-and-liquidation | 5 |
| glossary/leverage | lessons/leverage-and-liquidation, glossary/liquidation, glossary/perpetual-futures, lessons/risk-and-position-size | 6 |
| glossary/liquidation | lessons/leverage-and-liquidation, glossary/leverage, glossary/perpetual-futures, glossary/stop-loss | 5 |
| glossary/market-order-vs-limit-order | glossary/slippage, glossary/stop-loss, lessons/volume, lessons/trading-plan | 5 |
| glossary/perpetual-futures | glossary/funding-rate, glossary/leverage, guides/crypto-tax-india, lessons/leverage-and-liquidation | 7 |
| glossary/private-key-and-seed-phrase | safety/check-a-crypto-app, safety/what-to-do-if-cheated, guides/choosing-a-crypto-exchange, glossary/stablecoin-usdt | 4 |
| glossary/risk-reward-ratio | glossary/win-rate, glossary/stop-loss, guides/how-to-read-a-signal, patterns/three-white-soldiers | 8 |
| glossary/slippage | glossary/market-order-vs-limit-order, lessons/volume, lessons/timeframes, glossary/stop-loss | 7 |
| glossary/stablecoin-usdt | guides/crypto-tax-india, glossary/tds-on-crypto, safety/fake-signal-groups, guides/choosing-a-crypto-exchange | 4 |
| glossary/stop-loss | lessons/risk-and-position-size, glossary/slippage, glossary/market-order-vs-limit-order, patterns/hammer, lessons/trading-psychology | 12 |
| glossary/tds-on-crypto | guides/crypto-tax-india, guides/choosing-a-crypto-exchange, guides/trading-journal, glossary/stablecoin-usdt | 3 |
| glossary/win-rate | glossary/risk-reward-ratio, patterns/ascending-triangle, patterns/bull-flag, guides/how-to-read-a-signal, glossary/backtesting | 12 |
| safety/check-a-crypto-app | safety/fake-signal-groups, guides/choosing-a-crypto-exchange, safety/what-to-do-if-cheated, glossary/private-key-and-seed-phrase, guides/beginner-mistakes | 4 |
| safety/fake-signal-groups | safety/check-a-crypto-app, safety/what-to-do-if-cheated, guides/how-to-read-a-signal, lessons/trading-psychology, glossary/win-rate | 7 |
| safety/what-to-do-if-cheated | safety/fake-signal-groups, safety/check-a-crypto-app, guides/choosing-a-crypto-exchange, glossary/private-key-and-seed-phrase, lessons/trading-psychology | 5 |
| pages/about | guides/we-tested-15-patterns, safety/fake-signal-groups, lessons/reading-candles | 0 |
| pages/corrections | guides/we-tested-15-patterns, guides/crypto-tax-india, safety/what-to-do-if-cheated | 2 |
| pages/method | guides/we-tested-15-patterns, glossary/backtesting, glossary/atr, glossary/win-rate | 1 |
