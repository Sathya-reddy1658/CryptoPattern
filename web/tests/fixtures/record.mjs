/**
 * Saves real one-second, one-minute and one-hour candles from the exchange for tests/tracker-real.test.ts.
 * Run once: node tests/fixtures/record.mjs
 * Format: { "1s": [[openTime / 1000, open, high, low, close], ...], "1m": ..., "1h": ... }
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const STEP = { "1h": 3_600_000, "1m": 60_000, "1s": 1_000 };
const WINDOWS = {
  // Bitcoin fell from about $38,000 to $30,000 and bounced within hours.
  "btc-crash-2021-05-19": ["BTCUSDT", "2021-05-19T11:00:00Z", "2021-05-19T17:00:00Z"],
  // The exchange was down from 04:01 to 08:45 UTC, so candles are missing.
  "btc-outage-2021-04-25": ["BTCUSDT", "2021-04-25T01:00:00Z", "2021-04-25T12:00:00Z"],
};

async function page(symbol, interval, from, to) {
  const url = `https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=${interval}&startTime=${from}&endTime=${to - 1}&limit=1000`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Exchange answered ${response.status}`);
  return (await response.json()).map(([t, o, h, l, c]) => [t / 1000, ...[o, h, l, c].map(Number)]);
}

for (const [name, [symbol, start, end]] of Object.entries(WINDOWS)) {
  const [from, to] = [Date.parse(start), Date.parse(end)];
  const data = {};
  for (const [interval, step] of Object.entries(STEP)) {
    const starts = [];
    for (let t = from; t < to; t += 1000 * step) starts.push(t);
    const rows = [];
    while (starts.length) {
      const batch = starts.splice(0, 6);
      rows.push(...(await Promise.all(batch.map((t) => page(symbol, interval, t, Math.min(to, t + 1000 * step))))).flat());
    }
    data[interval] = rows;
  }
  writeFileSync(new URL(`${name}.json.gz`, import.meta.url), gzipSync(JSON.stringify(data), { level: 9 }));
  console.log(name, Object.entries(data).map(([k, v]) => `${k}: ${v.length}`).join(", "));
}
