"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Bars } from "@/components/scenes/bars";
import { rupees } from "@/lib/ui/i18n";
import { priceText } from "@/lib/ui/signals";
import { seeded } from "@/lib/ui/random";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** A price with no more digits than anyone would type: about one part in five thousand. */
export const neat = (v: number) => {
  const step = 10 ** Math.floor(Math.log10(v) - 3);
  return Number((Math.round(v / step) * step).toPrecision(7));
};

const rand = seeded(61);
/** Made-up candles that end at the entry. Only their shape is used: 0 is the entry, 1 is one stop-distance away. */
const SHAPE = Array.from({ length: 26 }).reduce<{ open: number; close: number; high: number; low: number }[]>((list, _, i) => {
  const open = list.at(-1)?.close ?? -0.9;
  const close = i === 25 ? 0 : open + (rand() - 0.42) * 0.42 + (0 - open) * 0.05;
  return [...list, { open, close, high: Math.max(open, close) + rand() * 0.16, low: Math.min(open, close) - rand() * 0.16 }];
}, []);

interface LineProps {
  name: string;
  price: number;
  top: number;
  tone: "gold" | "down" | "up";
  onDrag: (e: PointerEvent<HTMLElement>) => void;
  onKey: (step: number) => void;
}
/** A price line you can take hold of, with a finger, a mouse or the arrow keys. */
function Grip({ name, price, top, tone, onDrag, onKey }: LineProps) {
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (!step) return;
    e.preventDefault();
    onKey(step);
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={name}
      aria-valuenow={price}
      aria-valuetext={priceText(price)}
      className="grip num"
      data-tone={tone}
      style={{ top: `${top}%` }}
      onKeyDown={keys}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onDrag(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && onDrag(e)}
    >
      <span className="grip-name">
        {name} <b>{priceText(price)}</b>
      </span>
      <span aria-hidden className="grip-knob" />
    </div>
  );
}

/** The chart of the size tool. Pull the stop or the entry, and the size follows. */
export function StopChart({ entry, stop, names, tag, onEntry, onStop }: { entry: number; stop: number; names: { entry: string; stop: string }; tag: string; onEntry: (v: number) => void; onStop: (v: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState<{ low: number; high: number } | null>(null);
  const distance = Math.abs(entry - stop);
  // While a line is held the prices beside it stand still. Let go, and the chart fits itself again.
  const room = Math.max(distance * 1.9, entry * 0.004);
  const view = held ?? { low: entry - room, high: entry + room };
  const y = (p: number) => clamp(((view.high - p) / (view.high - view.low)) * 100, 0, 100);
  const long = stop < entry;
  const reach = Math.max(room / 2.1, entry * 0.002);
  const drag = (change: (v: number) => void, other: number) => (e: PointerEvent<HTMLElement>) => {
    const r = box.current!.getBoundingClientRect();
    const now = held ?? view;
    if (!held) {
      setHeld(now);
      const end = () => {
        setHeld(null);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
      };
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    }
    const at = clamp((e.clientY - r.top) / r.height, 0.03, 0.97);
    const price = neat(now.high - at * (now.high - now.low));
    if (price > 0 && Math.abs(price - other) / other >= 0.0005) change(price);
  };
  const nudge = (change: (v: number) => void, from: number, other: number) => (step: number) => {
    const price = neat(from + step * entry * 0.001);
    if (price > 0 && price !== other) change(price);
  };
  const [top, bottom] = [Math.min(y(entry), y(stop)), Math.max(y(entry), y(stop))];
  return (
    <div ref={box} className="stop-chart">
      <span aria-hidden className="stop-band" style={{ top: `${top}%`, height: `${bottom - top}%` }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-y-0 left-0 h-full w-[62%]">
        <Bars bars={SHAPE.map((b) => { const p = (v: number) => entry + v * reach * (long ? 1 : -1); return { open: p(b.open), close: p(b.close), high: p(long ? b.high : b.low), low: p(long ? b.low : b.high) }; })} head={SHAPE.length} slot={100 / SHAPE.length} y={y} />
      </svg>
      <span className="tag tag-example absolute left-2 top-2">{tag}</span>
      <Grip name={names.entry} price={entry} top={y(entry)} tone="gold" onDrag={drag(onEntry, stop)} onKey={nudge(onEntry, entry, stop)} />
      <Grip name={names.stop} price={stop} top={y(stop)} tone="down" onDrag={drag(onStop, entry)} onKey={nudge(onStop, stop, entry)} />
    </div>
  );
}

/** A gauge: the dashed mark is your account, gold is the trade, red at the bottom is the loss, and that part never changes. */
export function Tank({ amount, account, loss, words }: { amount: number; account: number; loss: number; words: { account: string; loss: string } }) {
  const known = account > 0;
  const fill = known ? amount / account : 0.6;
  const over = known && fill > 1;
  return (
    <div aria-hidden className="vat" data-over={over || undefined}>
      <div className="vat-glass">
        <span className="vat-gold" style={{ transform: `scaleY(${clamp(fill * 0.78, 0.012, 1)})` }} />
        <span className="vat-loss" style={{ transform: `scaleY(${clamp((loss / (known ? account : amount)) * 0.78, 0.008, 1)})` }} />
        {known && <i className="vat-line" />}
      </div>
      {known && <p className="vat-word">{`${words.account} ${rupees(account)}`}</p>}
    </div>
  );
}

/** The result at every exit price. Dashed is before fees, solid is after, and the gold between them is the fee. */
export function ProfitLine({ entry, exit, span, fees, amount, long, words }: { entry: number; exit: number; span: number; fees: number; amount: number; long: boolean; words: { before: string; after: string; fees: string; entry: string } }) {
  const way = long ? 1 : -1;
  const top = span + fees;
  const x = (move: number) => 50 + (clamp(move, -span, span) / span) * 50;
  const y = (result: number) => 50 - (result / top) * 46;
  const move = exit / entry - 1;
  const [gross, net] = [move * way, move * way - fees];
  const even = fees * way;
  const line = (cut: number) => [-span, span].map((m) => `${x(m)},${y(m * way - cut)}`);
  const [before, after] = [line(0), line(fees)];
  // The solid line changes colour where the fee is earned back.
  const loss = long ? `${after[0]} ${x(even)},50` : `${x(even)},50 ${after[1]}`;
  const gain = long ? `${x(even)},50 ${after[1]}` : `${after[0]} ${x(even)},50`;
  const at = x(move);
  return (
    <div className="pl num">
      <div aria-hidden className="pl-chart">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {[4, 27, 73, 96].map((v) => (
            <line key={v} x1="0" x2="100" y1={v} y2={v} className="pl-grid" />
          ))}
          <line x1="50" x2="50" y1="0" y2="100" className="pl-grid" />
          <polygon points={`${before.join(" ")} ${after[1]} ${after[0]}`} className="pl-fee" />
          <line x1="0" x2="100" y1="50" y2="50" className="pl-zero" />
          <polyline points={before.join(" ")} className="pl-before" />
          {fees < span && <polyline points={loss} className="pl-loss" />}
          {fees < span && <polyline points={gain} className="pl-gain" />}
          {fees >= span && <polyline points={after.join(" ")} className="pl-loss" />}
          <line x1={at} x2={at} y1="0" y2="100" className="pl-at" />
        </svg>
        <span className="pl-name pl-entry">
          {words.entry} {priceText(entry)}
        </span>
        <span className="pl-name pl-nil">₹0</span>
        <span className="pl-dot" style={{ left: `${at}%`, top: `${y(net)}%` }} data-side={net < 0 ? "down" : "up"}>
          <b data-left={at > 60 || undefined}>
            {net > 0 && "+"}
            {rupees(net * amount)}
          </b>
        </span>
        <span className="pl-gross" style={{ left: `${at}%`, top: `${y(gross)}%` }} />
      </div>
      <ul className="pl-key">
        <li data-of="before">{words.before}</li>
        <li data-of="after">{words.after}</li>
        <li data-of="fee">
          {words.fees} {rupees(fees * amount)}
        </li>
      </ul>
    </div>
  );
}

/** Step by step from what you won to what is left. The tax is cut from the whole win, before the losses are looked at. */
export function TaxSteps({ gains, losses, due, words }: { gains: number; losses: number; due: number; words: { gains: string; losses: string; tax: string; left: string } }) {
  const rest = gains - due - losses;
  const high = Math.max(gains, 1);
  const low = Math.min(0, rest, gains - due - losses);
  const y = (v: number) => ((high - v) / (high - low)) * 100;
  const steps = [
    { key: "won", from: 0, to: gains, name: words.gains, value: gains },
    { key: "tax", from: gains, to: gains - due, name: words.tax, value: -due },
    { key: "lost", from: gains - due, to: rest, name: words.losses, value: -losses },
    { key: rest < 0 ? "minus" : "left", from: 0, to: rest, name: words.left, value: rest },
  ];
  return (
    <div className="steps num">
      <div aria-hidden className="steps-chart">
        <span className="steps-zero" style={{ top: `${y(0)}%` }} />
        {steps.map((s, i) => (
          <div key={i}>
            <span className="steps-bar" data-of={s.key} style={{ top: `${y(Math.max(s.from, s.to))}%`, height: `max(2px, ${(Math.abs(s.from - s.to) / (high - low)) * 100}%)` }} />
            {i < 3 && <span className="steps-join" style={{ top: `${y(s.to)}%` }} />}
          </div>
        ))}
      </div>
      <dl>
        {steps.map((s) => (
          <div key={s.key}>
            <dt>{s.name}</dt>
            <dd data-of={s.key}>{rupees(s.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
