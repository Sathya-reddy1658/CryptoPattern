# Pattern study: rules, fixed before testing

These rules were written and committed before the first run on real data. If a rule had to change
because of a bug, the change is listed at the bottom. Nothing here was changed to make a pattern
look better.

## Data

| Item | Choice |
|---|---|
| Coins | Bitcoin (BTCUSDT) and Ethereum (ETHUSDT), spot prices |
| Source | Binance public market data (`data-api.binance.vision`), used as a price source only. This is not a recommendation of any exchange |
| Period | From the first candle available (17 August 2017) to 30 September 2026 |
| Why it stops there | A fixed end date makes the study repeatable. It also keeps the last three months out, so nothing here can be read as a view on today's market |
| Main timeframe | 4-hour candles. All headline numbers use this |
| Second timeframe | 1-day candles, reported as a cross-check |

## How each test trade works

1. The pattern must be complete. We decide only when the last candle has closed.
2. Entry is the opening price of the **next** candle. We never use information from the future.
3. ATR means the average true range of the last 14 candles, a measure of normal candle size.
4. Target: 2 ATR in the direction the textbook predicts.
5. Stop: 2 ATR in the opposite direction. Target and stop are the same distance away, so a coin toss would score near 50%.
6. If neither is touched within 30 candles, the case is **unclear** and we exit at that close.
7. If one candle touches both target and stop, we count it as a **failure**, because we cannot know which came first.
8. While one test trade is open, we skip new signals of the same pattern on the same coin. This stops one move being counted many times.
9. Cost: 0.30% per round trip (0.10% fee plus 0.05% slippage, on each side). Many Indian platforms cost more.
10. Tax, TDS and funding costs are not included. They would make every result worse.

## What the words mean

- **Worked (success rate):** target touched first.
- **Failed (failure rate):** stop touched first.
- **Unclear:** neither within 30 candles. Worked + failed + unclear = 100%.
- **Average move:** average move from entry to exit, in the direction the textbook predicts, before costs.
- **Average after costs:** the same number minus 0.30%.
- **Chance score:** the success rate if you entered on *every* candle in the same period, using the same coin mix, direction mix, target and stop. A pattern is only interesting if it beats this.
- **Trend-only score** (candlesticks only): the same, but entering on every candle that came after the same kind of trend. It shows whether the candle shape adds anything.

## The verdict, decided in advance

We test whether the success rate differs from the chance score (exact binomial test, two-sided). Because
we test 15 patterns, one could look good by luck, so we correct for that (Holm method).

| Verdict | Rule |
|---|---|
| `too-few` | Fewer than 30 cases |
| `better-than-chance` | Above the chance score, corrected p below 0.05 |
| `worse-than-chance` | Below the chance score, corrected p below 0.05 |
| `no-clear-difference` | Everything else |

## Shared definitions

- **Body:** distance between open and close. **Range:** high minus low. **Wick:** the part of the range outside the body.
- **Prior ATR:** ATR just before the pattern starts, so the pattern does not measure itself.
- **Falling before the pattern:** the close just before the pattern is below its 20-candle average, and below the close 10 candles earlier. **Rising** is the mirror image.
- **Swing high:** a high that is above the 5 highs before it and not below the 5 highs after it. It is only known 5 candles later, and we only use it from then. **Swing low** is the mirror image.
- Crypto trades all day and all week, so a candle nearly always opens where the last one closed. Textbook rules that need a gap cannot work here. We say so where we dropped a gap.

## Candlestick patterns

| Pattern | Expected | Rule |
|---|---|---|
| Hammer | up | Falling before. Range at least 1 prior ATR. Body more than 5% of range. Lower wick at least 2 times the body. Upper wick at most 10% of range |
| Hanging man | down | Exactly the hammer candle, but rising before |
| Shooting star | down | Rising before. Range at least 1 prior ATR. Body more than 5% of range. Upper wick at least 2 times the body. Lower wick at most 10% of range |
| Bullish engulfing | up | Falling before. Red candle, then green candle. The green body opens at or below the red close (tolerance 0.05 ATR), closes above the red open, and is at least 0.5 prior ATR |
| Bearish engulfing | down | Mirror image of bullish engulfing |
| Doji | against the earlier trend | Body at most 5% of range. Range at least 0.5 prior ATR. Falling before: expect up. Rising before: expect down. Neither: skipped |
| Morning star | up | Falling before. Candle 1 red, body at least 0.6 prior ATR. Candle 2 body at most 30% of candle 1's body. Candle 3 green, closing above the middle of candle 1's body. No gap needed |
| Evening star | down | Mirror image of morning star |
| Three white soldiers | up | Falling before. Three green candles, each body at least 0.5 prior ATR, each closing higher than the last, each upper wick at most 30% of its range |

## Chart patterns

ATR here is the ATR of the candle before the breakout. "First close" means no earlier candle since the last swing point had closed beyond the line.

| Pattern | Expected | Rule |
|---|---|---|
| Double bottom | up | The last two swing lows are 10 to 60 candles apart and within 0.5 ATR of each other. Price was lower at the first low than 20 candles before it. The highest high between them (neckline) is at least 2 ATR above their average. Signal: first close above the neckline, at most 30 candles after the second low |
| Double top | down | Mirror image of double bottom |
| Head and shoulders | down | The last three swing highs. The middle one is at least 1 ATR above both others. The outer two are within 1 ATR of each other. 15 to 100 candles from first to last. The neckline joins the lowest low on each side of the head. Signal: first close below the neckline, at most 30 candles after the right shoulder |
| Bull flag | up | A rise of at least 4 ATR in at most 10 candles, ending at a high. Then 5 to 20 candles that stay at or below that high, drift down or sideways (falling straight-line fit of closes), and give back at most half the rise. Signal: first close above every high of the flag |
| Ascending triangle | up | The last two swing highs are within 0.5 ATR of each other. The last two swing lows rise by at least 0.5 ATR. All four fit in 15 to 60 candles. Signal: first close above both highs, at most 30 candles after the last swing point |
| Symmetrical triangle | the way it breaks | The last two swing highs fall by at least 0.5 ATR, and the last two swing lows rise by at least 0.5 ATR. All four fit in 15 to 60 candles. Signal: first close outside the two lines joining them, before the lines meet, at most 30 candles after the last swing point |

## Known limits

- Two coins, one price source. Smaller coins may behave differently.
- Our rules are one fair reading of each pattern. A trader using their eyes may pick differently, and nobody can test that exactly.
- Equal target and stop make patterns comparable. They are not how every trader exits. We also report 1 ATR and 3 ATR distances.
- Bitcoin and Ethereum often move together, so the two coins are not fully independent evidence.
- The past does not predict the future. This is education, not a forecast or advice.

## Change log

- First version: 29 December 2026, before any results were seen.
- 29 December 2026, after the first run: added counts, longest failing run and average stop distance to the output. These describe the same trades. No pattern rule, exit, cost or verdict test was changed.
