import type { Candle } from "@/lib/contracts";

/** Live candles on a canvas, newest at the right, with a line at the last price and one at your entry. */
export function drawCandles(el: HTMLCanvasElement, candles: Candle[], shown: number, entry: number | null = null) {
  const c = el.getContext("2d");
  if (!c || !candles.length) return;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [el.clientWidth, el.clientHeight];
  if (el.width !== Math.round(w * scale) || el.height !== Math.round(h * scale)) Object.assign(el, { width: Math.round(w * scale), height: Math.round(h * scale) });
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, w, h);
  const bars = candles.slice(-shown).map((k) => ({ open: Number(k.open), high: Number(k.high), low: Number(k.low), close: Number(k.close) }));
  const low = Math.min(...bars.map((b) => b.low), entry ?? Infinity);
  const high = Math.max(...bars.map((b) => b.high), entry ?? -Infinity);
  const y = (p: number) => 10 + ((high - p) / (high - low || 1)) * (h - 20);
  const slot = w / shown;
  bars.forEach((b, i) => {
    const x = (i + shown - bars.length) * slot;
    c.fillStyle = b.close >= b.open ? "#19f58c" : "#ff4a68";
    c.fillRect(x + slot / 2 - 0.75, y(b.high), 1.5, Math.max(1, y(b.low) - y(b.high)));
    c.fillRect(x + slot * 0.16, y(Math.max(b.open, b.close)), slot * 0.68, Math.max(2, Math.abs(y(b.open) - y(b.close))));
  });
  const line = (p: number, tone: string, dash: number[], width: number) => {
    c.strokeStyle = tone;
    c.lineWidth = width;
    c.setLineDash(dash);
    c.beginPath();
    c.moveTo(0, y(p));
    c.lineTo(w, y(p));
    c.stroke();
    c.setLineDash([]);
  };
  line(bars[bars.length - 1].close, "#ffc53d", [4, 4], 1);
  if (entry !== null) line(entry, "#ffffff", [], 2);
}
