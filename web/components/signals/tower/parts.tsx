"use client";

import type { FullSignal, Signal } from "@/lib/contracts";
import type { BoardCopy } from "@/components/signals/board-card";
import { fill } from "@/lib/ui/fill";
import { awayFrom, between, heightOf, liftKind, routeOf, stopFloor, type LiftKind } from "@/lib/ui/lift";
import type { LiftWords } from "@/lib/ui/lift-words";
import { priceText, signedPercent } from "@/lib/ui/signals";
import { useSignalPrice } from "./use-price";

export interface TowerCopy {
  board: BoardCopy;
  lift: LiftWords;
}

/** One shape per state, so nobody has to tell them apart by colour. */
export function StateIcon({ kind, className = "size-6" }: { kind: LiftKind | "moving"; className?: string }) {
  const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "square" as const };
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`}>
      {kind === "running" && <path d="M12 3 21 13H15V21H9V13H3z" fill="currentColor" />}
      {kind === "moving" && <path d="M12 2 18.5 9H5.5zM12 22 5.5 15H18.5z" fill="currentColor" />}
      {kind === "waiting" && <path d="M6 3H18M6 21H18M7 3C7 9 17 15 17 21M17 3C17 9 7 15 7 21" {...line} />}
      {kind === "top" && <path d="M7 21V4M7 5H19L15 9.5 19 14H7" {...line} />}
      {kind === "stopped" && <path d="M8 2H16L22 8V16L16 22H8L2 16V8zM8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5" {...line} />}
      {kind === "ground" && <path d="M4 9H20M4 15H20" {...line} />}
      {kind === "parked" && <path d="M8 4V20M16 4V20" {...line} />}
      {kind === "cancelled" && <path d="M4 20 20 4M12 2.5A9.5 9.5 0 1 0 12 21.5 9.5 9.5 0 1 0 12 2.5" {...line} />}
      {kind === "locked" && <path d="M5 10H19V21H5zM8 10V7A4 4 0 0 1 16 7V10M12 14V17" {...line} />}
    </svg>
  );
}

/** Next to the word "Active": it can go either way. Only a target that was hit gets the arrow up. */
export const wordIcon = (s: Signal) => (s.status === "active" && !s.locked ? "moving" : liftKind(s));

/** The colour family of a signal. Finished ones follow their result after fees. */
export function toneOf(s: Signal): "up" | "down" | "gold" | "grey" | "pro" {
  const kind = liftKind(s);
  if (s.locked) return "pro";
  if (kind === "waiting") return "gold";
  if (kind === "cancelled") return "grey";
  if (kind === "running") return "up";
  if (kind === "stopped") return "down";
  const r = s.resultAfterFees ?? 0;
  return Math.abs(r) < 0.0005 ? "grey" : r > 0 ? "up" : "down";
}

export function Tags({ signal, copy }: { signal: Signal; copy: BoardCopy }) {
  const long = signal.direction === "long";
  return (
    <>
      <span className={`tag ${long ? "tag-up" : "tag-down"}`}>{long ? "▲ LONG" : "▼ SHORT"}</span>
      <span className="tag tag-plain">{signal.timeframe}</span>
      {signal.example && <span className="tag tag-example">{copy.example}</span>}
    </>
  );
}

export function StateWord({ signal, copy }: { signal: Signal; copy: BoardCopy }) {
  return (
    <span className={`tone-${toneOf(signal)} inline-flex items-center gap-2 font-bold text-[var(--tone-text)]`}>
      <StateIcon kind={wordIcon(signal)} className="size-5" />
      {copy.status[signal.status]}
    </span>
  );
}

/** Stop on the left, next target on the right, and the price pulled between them. Nothing without a price: PriceNow says so. */
export function Pull({ signal, copy }: { signal: FullSignal; copy: TowerCopy }) {
  const price = useSignalPrice(signal.symbol);
  const { words } = copy.board;
  if (price === null) return null;
  if (signal.status === "waiting")
    return (
      <p className="num text-lg">
        <strong className="text-gold">{awayFrom(price, signal.entry)}</strong> {words.toEntry}
      </p>
    );
  const n = Math.min(stopFloor(signal.events) + 2, 3);
  const at = between(signal, price);
  return (
    <div className="num">
      <div aria-hidden className="pull">
        <span className="pull-stop" style={{ transform: `scaleX(${at})` }} />
        <span className="pull-mark" style={{ transform: `translateX(${at * 100}%)` }}>
          <i />
        </span>
      </div>
      <p className="mt-2 flex justify-between gap-4 text-base leading-tight">
        <span>
          <strong className="text-[var(--down-text)]">{awayFrom(price, signal.currentStop ?? signal.stop)}</strong> {words.toStop}
        </span>
        <span className="text-right">
          <strong className="text-up">{awayFrom(price, signal.targets[n - 1])}</strong> {fill(words.toTarget, { n })}
        </span>
      </p>
    </div>
  );
}

/** The way a finished lift took: five floors and one line. The shape alone tells a win from a loss. */
export function Route({ signal, copy, className = "h-14 w-36" }: { signal: FullSignal; copy: TowerCopy; className?: string }) {
  const stops = routeOf(signal);
  if (stops.length === 0) return <span className="text-muted">{copy.lift.never}</span>;
  const y = (f: number) => (heightOf(f) - 8) * 0.6;
  const gap = 96 / Math.max(1, stops.length);
  const xy = stops.map((f, i) => [6 + gap * (i + 0.35), y(f)]);
  const [endX, endY] = xy[xy.length - 1];
  const last = stops[stops.length - 1];
  const r = copy.lift.route;
  const top = Math.max(...signal.events.map((e) => (e.kind.startsWith("tp") ? Number(e.kind[2]) : 0)));
  const label = [r.start, top > 0 && fill(r.up, { n: top }), signal.status === "stopped" ? r.down : top < 3 && copy.board.status[signal.status]].filter(Boolean).join(", ");
  return (
    <svg viewBox="0 0 108 56" role="img" aria-label={label} className={`overflow-visible ${className}`}>
      {[3, 2, 1, 0, -1].map((f) => (
        <path key={f} d={`M0 ${y(f)}H108`} stroke={f === 0 ? "var(--gold)" : f < 0 ? "var(--down)" : "var(--up)"} strokeOpacity={f === Math.round(last) ? 0.85 : 0.28} strokeWidth={1.2} />
      ))}
      <path d={`M${xy.map((p) => p.join(" ")).join("L")}`} fill="none" stroke="var(--tone)" strokeWidth={3} strokeLinejoin="round" className="route-line" pathLength={1} />
      {xy.slice(0, -1).map(([x, h], i) => (
        <circle key={i} cx={x} cy={h} r={2.6} fill="var(--fg)" />
      ))}
      <rect x={endX - 4.5} y={endY - 4.5} width={9} height={9} fill="var(--tone)" stroke="var(--night)" strokeWidth={1.5} />
    </svg>
  );
}

export function PriceNow({ signal, copy }: { signal: FullSignal; copy: TowerCopy }) {
  const price = useSignalPrice(signal.symbol);
  return <>{price === null ? copy.lift.noPrice : priceText(price)}</>;
}

export function Result({ signal, copy, big = false }: { signal: FullSignal; copy: BoardCopy; big?: boolean }) {
  if (signal.resultAfterFees === null) return null;
  return (
    <span className={`tone-${toneOf(signal)} num`}>
      <span className={`display text-[var(--tone-text)] ${big ? "text-5xl" : "text-3xl"}`}>{signedPercent(signal.resultAfterFees)}</span> <span className="whitespace-nowrap text-base text-muted">{copy.words.result}</span>
    </span>
  );
}

/** The same closed doors for every locked signal. There is nothing in them that depends on the signal. */
export function Doors({ open = false, children }: { open?: boolean; children?: React.ReactNode }) {
  return (
    <span aria-hidden data-open={open || undefined} className="lift-doors">
      <span className="lift-door lift-door-left" />
      <span className="lift-door lift-door-right" />
      <span className="lift-door-seal">{children ?? <StateIcon kind="locked" className="size-full" />}</span>
    </span>
  );
}
