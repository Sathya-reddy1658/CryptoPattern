"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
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

/** Your account is the glass. The trade is poured in. The red at the bottom is the loss, and it never changes. */
export function Tank({ amount, account, loss, words }: { amount: number; account: number; loss: number; words: { account: string; loss: string } }) {
  const known = account > 0;
  const fill = known ? amount / account : 0.6;
  const over = known && fill > 1;
  return (
    <div aria-hidden className="tank" data-over={over || undefined}>
      <div className="tank-glass">
        <span className="tank-gold" style={{ transform: `scaleY(${clamp(fill * 0.78, 0.012, 1)})` }} />
        <span className="tank-top" style={{ transform: `translateY(${-clamp(fill * 78, 1.2, 100)}%)` }} />
        <span className="tank-loss" style={{ transform: `scaleY(${clamp((loss / (known ? account : amount)) * 0.78, 0.008, 1)})` }} />
        {known && <i className="tank-line" />}
      </div>
      {over && (
        <>
          <span className="tank-spill" />
          <span className="tank-spill" />
        </>
      )}
      {known && <p className="tank-word">{`${words.account} ${rupees(account)}`}</p>}
    </div>
  );
}

/** Fees on one side, the price move on the other. Level means you made nothing. */
export function Balance({ gross, cost, words }: { gross: number; cost: number; words: { fees: string; gross: string } }) {
  // How far one side outweighs the other. A losing move adds to the fees' side.
  const tilt = clamp(((gross - cost) / Math.max(Math.abs(gross) + cost, 1e-9)) * 1.25, -1, 1) * 13;
  const [big, small] = [Math.max(Math.abs(gross), cost, 1e-9), 0.34];
  const size = (v: number) => clamp(Math.sqrt(Math.abs(v) / big), small, 1);
  return (
    <div className="balance num" style={{ "--tilt": `${tilt}deg` } as CSSProperties}>
      <span aria-hidden className="balance-post" />
      <span aria-hidden className="balance-beam" />
      <div className="balance-arm balance-left">
        <span aria-hidden className="balance-chain" />
        <div className="balance-plate">
          <span aria-hidden className="balance-weight bg-gold" style={{ transform: `scale(${size(cost)})` }} />
        </div>
        <p>
          {words.fees}
          <b>{rupees(-cost)}</b>
        </p>
      </div>
      <div className="balance-arm balance-right">
        <span aria-hidden className="balance-chain" />
        <div className="balance-plate">
          <span aria-hidden className={`balance-weight ${gross < 0 ? "balance-lift bg-down" : "bg-up"}`} style={{ transform: `scale(${size(gross)})` }} />
        </div>
        <p>
          {words.gross}
          <b>{rupees(gross)}</b>
        </p>
      </div>
    </div>
  );
}

const NOTES = 32;
/** 31.2% of 32 notes is ten of them. */
const CUT = 10;
/** Gains as a stack of notes. The tax takes its slice, and the losses beside it change nothing. */
export function Notes({ gains, losses, due, words }: { gains: number; losses: number; due: number; words: { gains: string; losses: string; tax: string } }) {
  const most = Math.max(gains, losses, 1);
  const high = (v: number) => (v > 0 ? clamp(v / most, 0.12, 1) : 0);
  const stack = (from: number, to: number, look: string, scale: number) => (
    <div aria-hidden className="stack" style={{ "--tall": scale } as CSSProperties}>
      {Array.from({ length: to - from }, (_, i) => (
        <i key={i} className={look} style={{ "--i": i, "--turn": `${(((i * 37) % 7) - 3) * 0.7}deg` } as CSSProperties} />
      ))}
    </div>
  );
  return (
    <div className="notes num">
      <div>
        <div className="notes-pile">
          {gains > 0 && stack(0, NOTES - CUT, "note-gain", high(gains))}
        </div>
        <p>
          {words.gains}
          <b>{rupees(gains)}</b>
        </p>
      </div>
      <div className="notes-tax">
        <div className="notes-pile">{due > 0 && stack(0, CUT, "note-tax", high(gains))}</div>
        <p>
          {words.tax}
          <b>{rupees(due)}</b>
        </p>
      </div>
      <div className="notes-lost">
        <div className="notes-pile">{losses > 0 && stack(0, NOTES, "note-loss", high(losses))}</div>
        <p>
          {words.losses}
          <b>{rupees(losses)}</b>
        </p>
      </div>
    </div>
  );
}
