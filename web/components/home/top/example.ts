/** The example signal on the card: the ETH plan from the site's own sample signals. Made up, and labelled so. */
export const EXAMPLE = { pair: "ETH / USDT", timeframe: "4h", entry: 1529, stop: 1491.3, target: 1566.8 };

export const price = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** The distance from the entry, as people read it: −2.5%. */
export const away = (to: number) => {
  const share = (to / EXAMPLE.entry - 1) * 100;
  return `${share < 0 ? "−" : "+"}${Math.abs(share).toFixed(1)}%`;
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
    const now = EXAMPLE.entry * (1 + (swing * 0.55) / 100);
    this.past.push(now);
    if (this.past.length > 60) this.past.shift();
    return now;
  }
  /** The line of the last prices in a box of 300 by 64. */
  line() {
    const [low, high] = [EXAMPLE.entry * 0.975, EXAMPLE.entry * 1.025];
    return this.past.map((v, i) => `${i ? "L" : "M"}${((i / 59) * 300).toFixed(1)} ${(64 - ((v - low) / (high - low)) * 64).toFixed(1)}`).join("");
  }
}
