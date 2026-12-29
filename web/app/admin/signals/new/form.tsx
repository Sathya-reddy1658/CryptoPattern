"use client";

import { useCallback, useEffect, useState } from "react";
import type { Candle, CandleInterval, CandlesResponse, SignalDirection } from "@/lib/contracts";
import { percent } from "../../ui";
import { Chart, levelsOf } from "../chart";

interface Props {
  id: string;
  symbols: readonly string[];
  patterns: string[];
  intervalMs: Record<CandleInterval, number>;
  feesRate: number;
}

const BOX = "mt-1 w-full rounded border border-neutral-500 p-3";
const PRICE_FIELDS = [
  ["entry", "Entry"],
  ["stop", "Stop"],
  ["tp1", "TP1"],
  ["tp2", "TP2"],
  ["tp3", "TP3"],
] as const;
type PriceField = (typeof PRICE_FIELDS)[number][0];
const NO_PRICES: Record<PriceField, string> = { entry: "", stop: "", tp1: "", tp2: "", tp3: "" };

/** Same number of decimals as the entry, but at least 4 meaningful digits. */
function roundLike(value: number, like: string) {
  const decimals = Math.max(like.split(".")[1]?.length ?? 0, Math.min(10, 3 - Math.floor(Math.log10(value))));
  return value.toFixed(Math.max(0, decimals)).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

/** What is wrong with the prices, or null. The server checks the same rules again. */
function problemWith(direction: SignalDirection, p: Record<PriceField, string>): string | null {
  const missing = PRICE_FIELDS.find(([key]) => !(Number(p[key]) > 0));
  if (missing) return `Fill in ${missing[1]}.`;
  const sign = direction === "long" ? 1 : -1;
  const line = [p.stop, p.entry, p.tp1, p.tp2, p.tp3].map((v) => Number(v) * sign);
  if (line.every((v, i) => i === 0 || v > line[i - 1])) return null;
  return direction === "long"
    ? "For a long, prices must go up in this order: stop, entry, TP1, TP2, TP3."
    : "For a short, prices must go down in this order: stop, entry, TP1, TP2, TP3.";
}

export function NewSignalForm({ id, symbols, patterns, intervalMs, feesRate }: Props) {
  const [symbol, setSymbol] = useState(symbols[0]);
  const [direction, setDirection] = useState<SignalDirection>("long");
  const [timeframe, setTimeframe] = useState<CandleInterval>("4h");
  const [prices, setPrices] = useState(NO_PRICES);
  const [live, setLive] = useState<string | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [tried, setTried] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [sending, setSending] = useState(false);

  const loadLive = useCallback(async (coin: string, signal?: AbortSignal) => {
    const response = await fetch(`/api/admin/market/price?symbol=${coin}`, { signal });
    if (!response.ok) throw new Error();
    return ((await response.json()) as { price: string }).price;
  }, []);

  useEffect(() => {
    const stop = new AbortController();
    const refresh = () =>
      loadLive(symbol, stop.signal)
        .then(setLive)
        .catch(() => !stop.signal.aborted && setLive(null));
    refresh();
    const timer = setInterval(refresh, 10_000);
    return () => {
      stop.abort();
      clearInterval(timer);
    };
  }, [symbol, loadLive]);

  useEffect(() => {
    const stop = new AbortController();
    const to = Date.now();
    const from = to - 80 * intervalMs[timeframe];
    fetch(`/api/market/candles?symbol=${symbol}&interval=${timeframe}&from=${from}&to=${to}`, { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<CandlesResponse>) : Promise.reject(new Error())))
      .then((body) => setCandles(body.candles))
      .catch(() => !stop.signal.aborted && setCandles([]));
    return () => stop.abort();
  }, [symbol, timeframe, intervalMs]);

  const change = (field: PriceField, value: string) => setPrices((p) => ({ ...p, [field]: value.replace(",", ".") }));
  const sign = direction === "long" ? 1 : -1;
  const entry = Number(prices.entry);
  const risk = (entry - Number(prices.stop)) * sign;
  const canFill = entry > 0 && Number(prices.stop) > 0 && risk > 0 && entry + 3 * risk * sign > 0;
  const fillTargets = () =>
    setPrices((p) => ({
      ...p,
      tp1: roundLike(entry + risk * sign, p.entry),
      tp2: roundLike(entry + 2 * risk * sign, p.entry),
      tp3: roundLike(entry + 3 * risk * sign, p.entry),
    }));

  const problem = problemWith(direction, prices);
  const targets = [prices.tp1, prices.tp2, prices.tp3];
  const rewards = targets.map((t) => ((Number(t) - entry) * sign) / risk);
  const planned = 0.5 * rewards[0] + 0.25 * rewards[1] + 0.25 * rewards[2];
  const moves = targets.map((t) => ((Number(t) - entry) / entry) * sign);

  return (
    <form
      method="post"
      action="/api/admin/signals/create"
      className="max-w-2xl space-y-4"
      onSubmit={(event) => {
        if (reviewing) return sending ? event.preventDefault() : setSending(true);
        event.preventDefault();
        setTried(true);
        if (!problem) setReviewing(true);
      }}
    >
      <input type="hidden" name="id" value={id} />
      <fieldset hidden={reviewing} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="font-medium">Coin</span>
            <select
              name="symbol"
              value={symbol}
              className={BOX}
              onChange={(e) => {
                setSymbol(e.target.value);
                setLive(null);
                setCandles([]);
                setPrices(NO_PRICES);
              }}
            >
              {symbols.map((s) => (
                <option key={s} value={s}>
                  {s.replace("USDT", "")}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="font-medium">Timeframe</span>
            <select name="timeframe" value={timeframe} className={BOX} onChange={(e) => setTimeframe(e.target.value as CandleInterval)}>
              {Object.keys(intervalMs).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="sr-only">Direction</legend>
          {(["long", "short"] as const).map((d) => (
            <label key={d} className="rounded border border-neutral-500 p-3 text-center has-[:checked]:bg-neutral-900 has-[:checked]:text-white">
              <input type="radio" name="direction" value={d} checked={direction === d} onChange={() => setDirection(d)} /> {d === "long" ? "Long (up)" : "Short (down)"}
            </label>
          ))}
        </fieldset>
        <p className="flex flex-wrap items-center gap-3">
          <span role="status">Live price: {live ?? "not available"}</span>
          <button
            type="button"
            disabled={!live}
            onClick={() => live && change("entry", live)}
            className="rounded border border-neutral-500 px-3 py-2 disabled:opacity-50"
          >
            Use as entry
          </button>
        </p>
        <div className="grid grid-cols-2 gap-3">
          {PRICE_FIELDS.slice(0, 2).map(([key, label]) => (
            <label key={key}>
              <span className="font-medium">{label}</span>
              <input name={key} inputMode="decimal" autoComplete="off" value={prices[key]} onChange={(e) => change(key, e.target.value)} className={BOX} />
            </label>
          ))}
        </div>
        <button
          type="button"
          disabled={!canFill}
          onClick={fillTargets}
          className="w-full rounded border border-neutral-500 p-3 disabled:opacity-50"
        >
          Fill targets at 1, 2 and 3 times the risk
        </button>
        <div className="grid grid-cols-3 gap-3">
          {PRICE_FIELDS.slice(2).map(([key, label]) => (
            <label key={key}>
              <span className="font-medium">{label}</span>
              <input name={key} inputMode="decimal" autoComplete="off" value={prices[key]} onChange={(e) => change(key, e.target.value)} className={BOX} />
            </label>
          ))}
        </div>
        <label className="block">
          <span className="font-medium">Reason (visitors will read it)</span>
          <textarea name="reason" rows={3} required minLength={3} maxLength={2000} className={BOX} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="font-medium">Pattern (optional)</span>
            <input name="pattern" list="patterns" autoCapitalize="none" autoComplete="off" placeholder="bull-flag" className={BOX} />
            <datalist id="patterns">
              {patterns.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <label>
            <span className="font-medium">Wait for entry</span>
            <select name="waitHours" defaultValue="168" className={BOX}>
              <option value="24">1 day</option>
              <option value="72">3 days</option>
              <option value="168">1 week</option>
              <option value="336">2 weeks</option>
              <option value="720">30 days</option>
            </select>
          </label>
        </div>
      </fieldset>

      {reviewing && (
        <section aria-live="polite" className="space-y-1 text-lg">
          <h2 className="text-xl font-bold">
            Check: {symbol.replace("USDT", "")} {direction}, {timeframe}
          </h2>
          <p>
            Entry {prices.entry}
            {live && ` (market now ${live}, ${percent(entry / Number(live) - 1)} away)`}
          </p>
          <p>
            Stop {prices.stop}: {percent(-risk / entry - feesRate)} after fees
          </p>
          <p>Targets {targets.join(" / ")}</p>
        </section>
      )}
      {!problem && (
        <p className="rounded bg-neutral-200 p-3">
          Risk to reward: 1 to {rewards.map((r) => r.toFixed(1)).join(" / ")}. If every target is hit, 1 to {planned.toFixed(2)} overall,{" "}
          {percent(0.5 * moves[0] + 0.25 * moves[1] + 0.25 * moves[2] - feesRate)} after fees.
        </p>
      )}
      {candles.length > 0 && (
        <Chart candles={candles} levels={levelsOf(prices.entry, prices.stop, targets)} label={`${symbol} ${timeframe} chart with your prices`} />
      )}
      {tried && problem && !reviewing && (
        <p role="alert" className="font-bold text-red-700">
          {problem}
        </p>
      )}
      {reviewing ? (
        <div className="grid grid-cols-2 gap-3">
          <input type="hidden" name="confirm" value="yes" />
          <button type="button" disabled={sending} onClick={() => setReviewing(false)} className="rounded border border-neutral-500 p-4">
            Go back
          </button>
          <button disabled={sending} className="rounded bg-neutral-900 p-4 font-bold text-white">
            {sending ? "Posting..." : "Post, it cannot be changed"}
          </button>
        </div>
      ) : (
        <button className="w-full rounded bg-neutral-900 p-4 font-bold text-white">Review</button>
      )}
    </form>
  );
}
