// Downloads the candles. Usage: node study/fetch.mjs [folder]
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const END = Date.UTC(2026, 9, 1) - 1; // last candle opens on or before 30 Sep 2026, UTC
const out = process.argv[2] ?? fileURLToPath(new URL("./data", import.meta.url));
mkdirSync(out, { recursive: true });

for (const symbol of ["BTCUSDT", "ETHUSDT"]) for (const interval of ["4h", "1d"]) {
  const rows = [];
  for (let from = 0; ;) {
    const url = `https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=${interval}&startTime=${from}&endTime=${END}&limit=1000`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    const page = await res.json();
    for (const k of page) rows.push(k.slice(0, 6).join(","));
    if (page.length < 1000) break;
    from = page.at(-1)[0] + 1;
    await new Promise((r) => setTimeout(r, 150));
  }
  const csv = "openTime,open,high,low,close,volume\n" + rows.join("\n") + "\n";
  writeFileSync(join(out, `${symbol}-${interval}.csv`), csv);
  console.log(symbol, interval, rows.length, createHash("sha256").update(csv).digest("hex"));
}
