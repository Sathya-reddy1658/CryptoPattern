"use client";

import { memo, useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import type { FullSignal, Signal } from "@/lib/contracts";
import { useDevice } from "@/lib/ui/capable";
import { floorOf, heightOf, inShaft, lastFloor, liftKind, stopFloor } from "@/lib/ui/lift";
import { motionAllowed } from "@/lib/ui/motion";
import { priceText, signedPercent, targetsHit } from "@/lib/ui/signals";
import { Doors, StateIcon, toneOf, wordIcon, type TowerCopy } from "./parts";
import { useSignalPrice } from "./use-price";

const FLOORS = [3, 2, 1, 0, -1] as const;
const toneAt = (floor: number) => (floor < 0 ? "down" : floor === 0 ? "gold" : "up");

/**
 * All signals as lifts in one building, on the same five floors. Real depth, made with CSS alone, so there is nothing
 * extra to download. Moving sideways through it shifts the near and far walls against each other.
 */
export function Tower({ signals, shown, picked, onPick, copy }: { signals: Signal[]; shown: Signal[]; picked: string | null; onPick: (id: string) => void; copy: TowerCopy }) {
  const hall = useRef<HTMLDivElement>(null);
  const light = useDevice()?.light ?? true;
  const names = { 3: "TP3", 2: "TP2", 1: "TP1", 0: copy.board.names.entry, [-1]: copy.board.names.stop } as Record<number, string>;
  const place = new Map(shown.map((s, i) => [s.id, i]));

  // The camera leans a little towards the mouse. Only the hall moves, so it costs one layer.
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (light || e.pointerType !== "mouse" || !hall.current || !motionAllowed()) return;
    const box = e.currentTarget.getBoundingClientRect();
    hall.current.style.setProperty("--turn", `${(((e.clientX - box.left) / box.width - 0.5) * 5).toFixed(2)}deg`);
    hall.current.style.setProperty("--tip", `${((0.5 - (e.clientY - box.top) / box.height) * 4).toFixed(2)}deg`);
  };
  const rest = () => {
    hall.current?.style.removeProperty("--turn");
    hall.current?.style.removeProperty("--tip");
  };

  // A lift picked in the list below may be out of sight in the building.
  useEffect(() => {
    const el = hall.current?.querySelector<HTMLElement>(`[data-lift="${picked}"]`);
    const view = hall.current?.parentElement;
    if (!el || !view) return;
    const x = Number(el.dataset.at) * el.offsetWidth;
    if (x < view.scrollLeft || x + el.offsetWidth > view.scrollLeft + view.clientWidth) view.scrollTo({ left: x - view.clientWidth / 2 + el.offsetWidth / 2, behavior: motionAllowed() ? "smooth" : "auto" });
  }, [picked]);

  return (
    <div className="tower" onPointerMove={lean} onPointerLeave={rest}>
      <div aria-hidden className="tower-names">
        {FLOORS.map((f) => (
          <span key={f} className={`tone-${toneAt(f)}`} style={{ top: `${heightOf(f)}%` }}>
            {names[f]}
          </span>
        ))}
      </div>
      <div className="tower-view" tabIndex={-1}>
        <div ref={hall} className="hall" style={{ "--n": Math.max(shown.length, 1) } as CSSProperties}>
          <div aria-hidden className="hall-back" />
          {FLOORS.map((f, i) => (
            <div key={f} aria-hidden className={`slab tone-${toneAt(f)}`} style={{ "--y": heightOf(f), "--i": FLOORS.length - i } as CSSProperties} />
          ))}
          <ul aria-label={copy.lift.tower}>
            {signals.map((s) => (
              <Shaft key={s.id} signal={s} at={place.get(s.id) ?? -1} on={s.id === picked} onPick={onPick} copy={copy} />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const Shaft = memo(function Shaft({ signal: s, at, on, onPick, copy }: { signal: Signal; at: number; on: boolean; onPick: (id: string) => void; copy: TowerCopy }) {
  const out = at < 0;
  const kind = liftKind(s);
  return (
    <li data-lift={s.id} data-at={Math.max(at, 0)} data-out={out || undefined} data-on={on || undefined} data-kind={kind} className={`shaft tone-${toneOf(s)}`} style={{ "--at": Math.max(at, 0) } as CSSProperties}>
      <span aria-hidden className="shaft-light" />
      <span aria-hidden className="shaft-side" />
      {s.locked ? <Doors /> : <Car signal={s} seen={!out} copy={copy} />}
      <button type="button" aria-pressed={on} disabled={out} onClick={() => onPick(s.id)} className="shaft-button">
        <span className="shaft-label">
          <span className="display text-2xl">{s.coin}</span>
          <span className={`text-sm font-bold ${s.direction === "long" ? "text-up" : "text-[var(--down-text)]"}`}>{s.direction === "long" ? "▲ LONG" : "▼ SHORT"}</span>
          <span className="shaft-state">
            <StateIcon kind={wordIcon(s)} className="size-4" />
            {s.locked ? copy.board.locked.badge : copy.board.status[s.status]}
          </span>
        </span>
      </button>
    </li>
  );
});

function Car({ signal: s, seen, copy }: { signal: FullSignal; seen: boolean; copy: TowerCopy }) {
  const kind = liftKind(s);
  const running = kind === "running";
  // Only a lift that is moving needs the price.
  const price = useSignalPrice(running && seen ? s.symbol : null);
  const floor = inShaft(running && price !== null ? floorOf(s, price) : kind === "waiting" || kind === "cancelled" ? 0 : lastFloor(s));
  const brake = running ? stopFloor(s.events) : -1;
  const hit = targetsHit(s);
  const lost = running && price === null;
  const from = Math.max(floor, 0);
  const text = running ? (price === null ? "?" : priceText(price)) : s.resultAfterFees !== null ? signedPercent(s.resultAfterFees) : "";
  return (
    <span className="shaft-inside" data-low={(running && floor < 0) || undefined} data-lost={lost || undefined}>
      <span aria-hidden className="cable" />
      {s.filledAt && <span aria-hidden className="trail" style={{ top: `${heightOf(from)}%`, height: `${heightOf(Math.min(floor, 0)) - heightOf(from)}%` }} />}
      {brake > -1 && <span aria-hidden className="brake" style={{ top: `${heightOf(brake)}%`, height: `${heightOf(-1) - heightOf(brake)}%` }} />}
      {[1, 2, 3].slice(0, hit).map((f) => (
        <span key={f} aria-hidden className="reached" style={{ top: `${heightOf(f)}%` }}>
          ✓
        </span>
      ))}
      <span className="car" style={{ "--y": heightOf(floor) } as CSSProperties}>
        <span aria-hidden className="car-left" />
        <span aria-hidden className="car-right" />
        <span aria-hidden className="car-top" />
        <span className="car-front">
          <StateIcon kind={kind} className={`size-5 ${running && floor < 0 ? "rotate-180" : ""}`} />
          {text && <span className="num">{text}</span>}
          {lost && <span className="sr-only">{copy.lift.lastSeen}</span>}
        </span>
      </span>
    </span>
  );
}
