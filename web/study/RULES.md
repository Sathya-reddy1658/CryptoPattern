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
we test many patterns, one could look good by luck, so we correct for that (Holm method): once across all
45 patterns, and once across the 6 course setups.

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

## Round 2: 30 more patterns

Written on 29 December 2026, **after** round 1 results were known but before any round 2 pattern was tested.
Data, entry, exits, costs and verdict rules are the same as in round 1.

| Candlestick | Expected | Rule |
|---|---|---|
| Dragonfly doji | up | Falling before. Body at most 5% of range, upper wick at most 10%. Range at least 0.5 prior ATR |
| Gravestone doji | down | Mirror image of dragonfly doji |
| Long-legged doji | against the earlier trend | Body at most 5% of range, each wick at least 35%. Range at least 1.5 prior ATR |
| Spinning top | against the earlier trend | Body more than 5% and at most 30% of range, each wick at least 25%. Range at least 0.5 prior ATR |
| Inverted hammer | up | The shooting star candle, but falling before |
| Bullish marubozu | up | Green. Body at least 90% of range and at least 1 prior ATR. Any earlier trend |
| Bearish marubozu | down | Mirror image of bullish marubozu |
| Bullish harami | up | Falling before. Red body at least 0.6 prior ATR, then a green body inside it, at most half its size |
| Bearish harami | down | Mirror image of bullish harami |
| Piercing line | up | Falling before. Red body at least 0.6 prior ATR. Then a green candle that opens at or below the red close (tolerance 0.05 ATR) and closes above the middle of the red body, but not above its open |
| Dark cloud cover | down | Mirror image of piercing line |
| Tweezer bottom | up | Falling before. Red then green, lows within 0.05 prior ATR of each other, each range at least 0.5 prior ATR |
| Tweezer top | down | Mirror image of tweezer bottom |
| Three black crows | down | Mirror image of three white soldiers |

| Chart pattern | Expected | Rule |
|---|---|---|
| Inverse head and shoulders | up | Mirror image of head and shoulders |
| Triple bottom | up | The last three swing lows within 0.75 ATR of each other, at least 8 candles apart, at most 120 in total. Price was lower at the first low than 20 candles before. Highest high between them (neckline) at least 2 ATR above their average. Signal: first close above it, at most 30 candles after the third low |
| Triple top | down | Mirror image of triple bottom |
| Descending triangle | down | Mirror image of ascending triangle |
| Bear flag | down | Mirror image of bull flag |
| Bullish pennant | up | Pole as in bull flag. Then 5 to 20 candles that stay at or below the pole high and give back at most half, with highs drifting down and lows drifting up (straight-line fits). Signal: first close above every high of the pennant |
| Bearish pennant | down | Mirror image of bullish pennant |
| Falling wedge | up | The last two swing highs fall by at least 0.5 ATR, the last two swing lows by at least 0.25 ATR, and the upper line falls faster. All four fit in 15 to 60 candles. Signal: first close above the upper line before the lines meet, at most 30 candles after the last swing. If price closes below the lower line first, there is no signal |
| Rising wedge | down | Mirror image of falling wedge |
| Cup and handle | up | Two swing highs (rims) 30 to 150 candles apart, within 1 ATR, nothing higher between. Lowest point at least 3 ATR below and in the middle half. At least two thirds of the middle-half candles close in the lower half of the cup. Handle: 5 to 29 candles, falling at most half the depth. Signal: first close above both rims |
| Inverse cup and handle | down | Mirror image of cup and handle |
| Rounding bottom | up | The last 40, 60 or 80 closes fit a U-shaped curve (R squared at least 0.8), lowest point in the middle third, at least 3 ATR deep. Signal: first close above the highest of the first 5 closes |
| Rounding top | down | Mirror image of rounding bottom |
| Rectangle | the way it breaks | The last two swing highs within 0.5 ATR, the last two swing lows within 0.5 ATR, at least 2 ATR tall, 15 to 60 candles. Signal: first close outside the lines, at most 30 candles after the last swing |
| Broadening formation | the way it breaks | The last two swing highs rise by at least 0.5 ATR and the last two swing lows fall by at least 0.5 ATR. Timing as in rectangle |
| Diamond top | down | Rising before. The middle of the last three swing highs is at least 0.5 ATR above the others, and the middle of the last three swing lows at least 0.5 ATR below the others. 20 to 100 candles. Signal: first close below the line joining the last two lows, at most 30 candles after the last swing |

## Course setups

Tested both ways up. Only the bullish side is written here; the bearish side is the mirror image.

| Setup | Rule |
|---|---|
| Fair value gap | Three candles where the third low is above the first high by at least 0.5 prior ATR, and the middle candle is green with a body of at least 1 prior ATR. Signal: first candle to come back to the gap within 30 candles, if it does not close below the gap |
| Order block | The last red candle before a push that, within 5 candles, closes at least 3 prior ATR above that candle's low and above the last swing high. Signal: first candle to come back to the red candle's range within 60 candles, if it does not close below it |
| Liquidity sweep | Price trades below the last swing low (at most 60 candles old, not broken before) and closes back above it in the same candle |
| Breakout and retest | First close above the last swing high (at most 60 candles old). Within 20 candles, price comes back to within 0.25 ATR of that level for the first time and closes above it |
| RSI | 14-candle RSI (Wilder) closes back above 30 after being below it |
| Average cross | The 50-candle average closes above the 200-candle average after being at or below it |

## Known limits

- Two coins, one price source. Smaller coins may behave differently.
- Our rules are one fair reading of each pattern. A trader using their eyes may pick differently, and nobody can test that exactly.
- Equal target and stop make patterns comparable. They are not how every trader exits. We also report 1 ATR and 3 ATR distances.
- Bitcoin and Ethereum often move together, so the two coins are not fully independent evidence.
- The past does not predict the future. This is education, not a forecast or advice.

## Change log

- First version: 29 December 2026, before any results were seen.
- 29 December 2026, after the first run: added counts, longest failing run and average stop distance to the output. These describe the same trades. No pattern rule, exit, cost or verdict test was changed.
- 29 December 2026: round 2 rules added (30 patterns, 6 setups) before testing them. Round 1 rules and trades are unchanged. The luck correction now covers all 45 patterns instead of 15, which is stricter.
