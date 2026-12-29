import { LEVELS, priceOf } from "@/lib/ui/trade";

const level = (id: keyof typeof LEVELS) => Math.round(priceOf(LEVELS[id]));
/**
 * The example signal on the card: the made-up trade that the scroll story plays further down.
 * Never put a signal from the board here. An open one can be locked later, and its prices would stay on the page.
 */
export const EXAMPLE = { pair: "BTC / USDT", timeframe: "4h", entry: level("entry"), stop: level("stop"), target: level("tp1") };

export const price = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 0 });
/** The distance from the entry, as people read it: −2%. */
export const away = (to: number) => {
  const share = (to / EXAMPLE.entry - 1) * 100;
  return `${share < 0 ? "−" : "+"}${+Math.abs(share).toFixed(1)}%`;
};
/** Place on the bar between the stop and the target, in percent. */
export const place = (v: number) => Math.min(100, Math.max(0, ((v - EXAMPLE.stop) / (EXAMPLE.target - EXAMPLE.stop)) * 100));

/** A price that wanders around the entry and stays between the stop and the target. The same every time, on server and browser. */
export class Wander {
  private angle = 0;
  private seed = 11;
  readonly past: number[] = [];
  constructor() {
    for (let i = 0; i < 60; i++) this.next();
  }
  next() {
    this.angle += 0.21;
    this.seed = (this.seed * 16807) % 2147483647;
    const swing = Math.sin(this.angle) * 2.1 + Math.sin(this.angle * 2.7) * 1.1 + (this.seed / 2147483647 - 0.5) * 0.8;
    const now = EXAMPLE.entry * (1 + (swing * 0.45) / 100);
    this.past.push(now);
    if (this.past.length > 60) this.past.shift();
    return now;
  }
  /** The line of the last prices in a box of 300 by 64. */
  line() {
    const [low, high] = [EXAMPLE.entry * 0.98, EXAMPLE.entry * 1.02];
    return this.past.map((v, i) => `${i ? "L" : "M"}${((i / 59) * 300).toFixed(1)} ${(64 - ((v - low) / (high - low)) * 64).toFixed(1)}`).join("");
  }
}
