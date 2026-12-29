/** Fills the cache with the 4-hour and daily history the game uses: `npm run market:seed`. Safe to run again. */
import type { CandleInterval } from "@/lib/contracts";
import { closeDb } from "@/db/client";
import { CHUNK_CANDLES, getCandles, INTERVAL_MS, SYMBOLS, type MarketSymbol } from "../market/candles";

async function main() {
  for (const symbol of Object.keys(SYMBOLS) as MarketSymbol[])
    for (const interval of ["4h", "1d"] satisfies CandleInterval[]) {
      // Four blocks at a time stays far below the exchange's limits.
      const span = 4 * CHUNK_CANDLES * INTERVAL_MS[interval];
      let total = 0;
      for (let from: number = SYMBOLS[symbol]; from < Date.now(); from += span)
        total += (await getCandles(symbol, interval, from, from + span)).length;
      console.log(`${symbol} ${interval}: ${total} candles`);
    }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(closeDb);
