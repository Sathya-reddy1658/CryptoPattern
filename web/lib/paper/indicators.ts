import type { Candle } from "@/lib/contracts";

/** Each returns one value per candle. NaN where there are not enough candles yet. */

export function ema(values: number[], length: number): number[] {
  const out: number[] = new Array(values.length).fill(NaN);
  if (values.length < length) return out;
  let now = values.slice(0, length).reduce((a, b) => a + b, 0) / length;
  out[length - 1] = now;
  const k = 2 / (length + 1);
  for (let i = length; i < values.length; i++) out[i] = now = values[i] * k + now * (1 - k);
  return out;
}

export function bollinger(values: number[], length = 20, width = 2) {
  const [middle, upper, lower] = [0, 1, 2].map(() => new Array<number>(values.length).fill(NaN));
  for (let i = length - 1; i < values.length; i++) {
    let sum = 0;
    for (let j = i - length + 1; j <= i; j++) sum += values[j];
    const mean = sum / length;
    let square = 0;
    for (let j = i - length + 1; j <= i; j++) square += (values[j] - mean) ** 2;
    const spread = width * Math.sqrt(square / length);
    [middle[i], upper[i], lower[i]] = [mean, mean + spread, mean - spread];
  }
  return { middle, upper, lower };
}

/** Wilder's RSI. */
export function rsi(values: number[], length = 14): number[] {
  const out: number[] = new Array(values.length).fill(NaN);
  if (values.length <= length) return out;
  let [up, down] = [0, 0];
  for (let i = 1; i <= length; i++) {
    const move = values[i] - values[i - 1];
    if (move > 0) up += move;
    else down -= move;
  }
  [up, down] = [up / length, down / length];
  const value = () => (up + down === 0 ? 50 : (100 * up) / (up + down));
  out[length] = value();
  for (let i = length + 1; i < values.length; i++) {
    const move = values[i] - values[i - 1];
    up = (up * (length - 1) + Math.max(0, move)) / length;
    down = (down * (length - 1) + Math.max(0, -move)) / length;
    out[i] = value();
  }
  return out;
}

/** How far the price usually travels: the middle height of recent candles, times three. */
export function swing(candles: Candle[]): number {
  const heights = candles.slice(-30).map((c) => c.high - c.low).sort((a, b) => a - b);
  return heights.length ? heights[Math.floor(heights.length / 2)] * 3 : 0;
}
