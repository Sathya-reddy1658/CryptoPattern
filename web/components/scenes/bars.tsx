import { clamp01, mix, type Bar } from "@/lib/ui/trade";

/** Turns a price into a height on a 0 to 100 picture. */
export const scale = (low: number, high: number, pad = 0.08) => {
  const room = (high - low) * pad || 1;
  return (p: number) => ((high + room - p) / (high - low + room * 2)) * 100;
};

const n = (v: number) => Math.round(v * 100) / 100;
const shape = (b: Bar, i: number, slot: number, y: (p: number) => number) => {
  const mid = (i + 0.5) * slot;
  const [top, bottom] = [y(Math.max(b.open, b.close)), y(Math.min(b.open, b.close))];
  const wick = slot * 0.07;
  return `M${n(mid - wick)} ${n(y(b.high))}h${n(wick * 2)}V${n(y(b.low))}h${n(-wick * 2)}zM${n(mid - slot * 0.35)} ${n(top)}h${n(slot * 0.7)}V${n(Math.max(bottom, top + 0.5))}h${n(-slot * 0.7)}z`;
};

/** The price at `head`, where 2.5 means two finished candles and half of the third. */
export function priceAt(bars: Bar[], head: number) {
  const i = Math.min(bars.length - 1, Math.max(0, Math.ceil(head) - 1));
  return mix(bars[i].open, bars[i].close, clamp01(head - i));
}

/** Candles up to `head`, as two paths. Put it in an svg with viewBox "0 0 100 100" that may stretch. */
export function Bars({ bars, head, slot, y, up = "var(--up)", down = "var(--down)" }: { bars: Bar[]; head: number; slot: number; y: (p: number) => number; up?: string; down?: string }) {
  let [rise, fall] = ["", ""];
  const full = Math.min(bars.length, Math.floor(head + 1e-6));
  const put = (b: Bar, i: number) => (b.close >= b.open ? (rise += shape(b, i, slot, y)) : (fall += shape(b, i, slot, y)));
  for (let i = 0; i < full; i++) put(bars[i], i);
  if (full < bars.length && head > full) {
    const b = bars[full];
    const t = head - full;
    const close = mix(b.open, b.close, t);
    put({ open: b.open, close, high: Math.max(b.open, close, mix(b.open, b.high, Math.min(1, t * 1.6))), low: Math.min(b.open, close, mix(b.open, b.low, Math.min(1, t * 1.6))) }, full);
  }
  return (
    <>
      <path d={rise} fill={up} />
      <path d={fall} fill={down} />
    </>
  );
}
