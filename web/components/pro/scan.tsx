"use client";

import { useEffect, useRef, useState } from "react";
import { Bars, priceAt, scale } from "@/components/scenes/bars";
import { SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import type { FullSignal } from "@/lib/contracts";
import { motionAllowed } from "@/lib/ui/motion";
import type { proCopy } from "@/lib/ui/copy";
import { ENTRY, STOP, TARGETS, text, won } from "./demo-trade";

type Copy = (typeof proCopy)["en"]["slider"];
/** From the end of the sharp rise to a price between entry and the first target. */
const bars = won.slice(9);
const SHOWN = 17;
const START = 13;
const ROOM = 28;
const y = scale(57_100, 64_400, 0.02);

/** One signal, seen by free and by PRO. A bar of light runs across and uncovers it. Drag it, or use the arrow keys. */
export function Scan({ signal, copy, board }: { signal: FullSignal; copy: Copy; board: BoardCopy }) {
  const [at, setAt] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  // The first time it is seen, the light sweeps across once to show what it does.
  useEffect(() => {
    const el = box.current;
    if (!el || !motionAllowed()) return;
    let frame = 0;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        let from = 0;
        const step = (now: number) => {
          from ||= now;
          const t = Math.min(1, (now - from) / 2600);
          if (touched.current) return;
          setAt(t < 0.62 ? 100 - 92 * (0.5 - 0.5 * Math.cos((Math.PI * t) / 0.62)) : 8 + 42 * (0.5 - 0.5 * Math.cos((Math.PI * (t - 0.62)) / 0.38)));
          if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.45 },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  const slot = 100 / ROOM;
  const now = priceAt(bars, SHOWN);
  const levels = [
    { name: "TP3", price: TARGETS[2], tone: "var(--up)" },
    { name: "TP2", price: TARGETS[1], tone: "var(--up)" },
    { name: "TP1", price: TARGETS[0], tone: "var(--up)" },
    { name: board.names.entry, price: ENTRY, tone: "var(--gold)" },
    { name: board.names.stop, price: STOP, tone: "var(--down-text)" },
  ];
  const head = (
    <div className="scan-head">
      <SignalHead signal={signal} copy={board} big />
      <div className="mt-2">
        <StatusLine signal={signal} copy={board} />
      </div>
    </div>
  );
  return (
    <div className="scan" ref={box}>
      <div className="scan-stage">
        <div className="scan-side scan-pro" inert={at > 90}>
          {head}
          <div className="scan-chart">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
              <rect x={slot * START} y={y(TARGETS[2])} width={100} height={y(ENTRY) - y(TARGETS[2])} fill="url(#scan-win)" />
              <rect x={slot * START} y={y(ENTRY)} width={100} height={y(STOP) - y(ENTRY)} fill="url(#scan-lose)" />
              <defs>
                <linearGradient id="scan-win" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#19f58c" stopOpacity=".3" />
                  <stop offset="1" stopColor="#19f58c" stopOpacity=".04" />
                </linearGradient>
                <linearGradient id="scan-lose" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#ff4a68" stopOpacity=".1" />
                  <stop offset="1" stopColor="#ff4a68" stopOpacity=".42" />
                </linearGradient>
              </defs>
              {levels.map((l) => (
                <path key={l.name} d={`M${slot * START} ${y(l.price)}H100`} stroke={l.tone} strokeWidth={2} vectorEffect="non-scaling-stroke" />
              ))}
              <Bars bars={bars} head={SHOWN} slot={slot} y={y} />
            </svg>
            {levels.map((l) => (
              <p key={l.name} className="num scan-level" style={{ top: `${y(l.price)}%`, color: l.tone }}>
                {l.name} <strong>{text(l.price)}</strong>
              </p>
            ))}
            <span aria-hidden className="scan-dot" style={{ top: `${y(now)}%`, left: `${slot * SHOWN}%` }} />
            <p className="num scan-now" style={{ top: `${y(now)}%`, left: `${slot * SHOWN}%` }}>
              {board.words.now} <strong>{text(now)}</strong>
            </p>
          </div>
          <p className="scan-why">
            <strong className="text-[#ffe08a]">{board.why}.</strong> {signal.reason}
          </p>
        </div>
        {/* What a locked card really shows. The numbers are not hidden here: on the live board the server never sends them. */}
        <div className="scan-side scan-free" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }} inert={at < 10}>
          {head}
          <div className="scan-chart">
            {levels.map((l, i) => (
              <span key={l.name} aria-hidden className="scan-ghost" style={{ top: `${y(l.price)}%` }}>
                <i />
                <b style={{ width: `${[24, 18, 28, 16, 22][i]}%` }} />
              </span>
            ))}
            <div className="scan-lock">
              <svg viewBox="0 0 48 56" aria-hidden className="h-14">
                <path d="M12 26V16a12 12 0 0 1 24 0v10" fill="none" stroke="#ffe08a" strokeWidth={5} />
                <rect x={4} y={26} width={40} height={28} fill="#ffc53d" />
                <rect x={21.5} y={33} width={5} height={13} fill="#1a1105" />
              </svg>
              <p className="display mt-3 text-2xl md:text-3xl">{board.locked.title}</p>
              <p className="mt-1.5">{board.locked.text}</p>
            </div>
          </div>
        </div>
        <span aria-hidden className="scan-beam" style={{ left: `${at}%` }}>
          <span className="scan-grip">⇆</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={at}
          onChange={(e) => {
            touched.current = true;
            setAt(Number(e.target.value));
          }}
          aria-label={copy.sub}
          className="scan-input"
        />
      </div>
      <p className="mt-4 flex justify-between gap-6 text-lg font-semibold">
        <span className={at > 12 ? "" : "text-muted"}>{copy.free}</span>
        <span className={`text-right ${at < 88 ? "text-gold" : "text-muted"}`}>{copy.pro}</span>
      </p>
    </div>
  );
}
