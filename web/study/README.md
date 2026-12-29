# Pattern study

Tests 45 classic patterns and 6 course setups on Bitcoin and Ethereum, August 2017 to September 2026. Needs Node 22 only. No packages.

```bash
node study/fetch.mjs            # download candles into study/data (not committed)
node study/run.mjs              # write results, examples, trades and summary.json
node study/lesson-facts.mjs     # small facts used in lessons
node study/gap-facts.mjs        # how often fair value gaps get filled
node study/course-facts.mjs     # coins falling together, averages, big moves
node study/shapes.mjs           # model candles for the 3D scenes, into content/shapes
node --test study/test.mjs      # check the detectors and the maths
python3 study/crosscheck.py     # second implementation of five patterns and one setup
node study/verify.mjs           # download again, rerun everything, compare every file
```

| Path | What it is |
|---|---|
| `RULES.md` | Every rule. Round 1 (15 patterns) and round 2 (30 patterns, 6 setups) were each written before testing |
| `results/<pattern>-4h.json` | Main result. `-1d.json` is the cross-check |
| `examples/<pattern>.json` | Latest failed and latest worked case, with candles to draw. Bitcoin, or Ethereum if Bitcoin has none |
| `trades/<pattern>-<timeframe>.csv` | Every test trade |
| `summary.json` | One line per result, plus data checksums |
| `lesson-facts.json` | How often price moves 5%, busiest hours, and so on |
| `course-facts.json` | How coins move together, how often price crosses its average, and the biggest candles |

## Result fields

The first eight match `PatternStudyResult` in `lib/contracts/study.ts`. All rates and moves are fractions.

- `averageMove`: from entry to exit, in the direction the pattern predicts, **before** costs. So a positive number is good for bearish patterns too.
- `averageMoveAfterCosts`: the number to show readers.
- `chanceRate`: score from entering on every candle. **Always show it next to `successRate`.**
- `trendOnlyRate`: the same, only after a similar trend (candlesticks only).
- `successRate95`, `averageMoveAfterCosts95`: likely range.
- `verdict`: `too-few`, `no-clear-difference`, `better-than-chance` or `worse-than-chance`. Rules in `RULES.md`.
- `byCoin`, `byPeriod`, `otherDistances`: splits. Small samples. Never use one as a headline.

If results change, update the pages, then run `node content/check.mjs`. It compares page text with these files.
