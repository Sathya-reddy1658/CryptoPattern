"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { FullSignal, Locale, Signal } from "@/lib/contracts";
import type { HomeCopy } from "@/lib/ui/home-copy";
import { href, shortDate } from "@/lib/ui/i18n";
import { motionAllowed } from "@/lib/ui/motion";

type Copy = HomeCopy["scene5Signals"];

const price = (s: string) => {
  const [whole, part] = s.split(".");
  return Number(whole).toLocaleString("en-US") + (part ? `.${part}` : "");
};

/** The path between things that really happened: posted, entry, targets, stop. Nothing in between is invented. */
function MiniChart({ signal }: { signal: FullSignal }) {
  const [entry, stop] = [Number(signal.entry), Number(signal.stop)];
  const targets = signal.targets.map(Number);
  const all = [entry, stop, ...targets];
  const [low, high] = [Math.min(...all), Math.max(...all)];
  const y = (v: number) => 104 - ((v - low) / (high - low)) * 92;
  const steps = signal.events.filter((e) => e.price !== null).map((e) => Number(e.price));
  const gap = 200 / Math.max(3, steps.length - 1 || 1);
  const points = steps.map((v, i) => [14 + i * gap, y(v)] as const);
  const won = signal.status !== "stopped";
  const line = points.map(([px, py], i) => `${i ? "L" : "M"}${px} ${py}`).join("");
  const end = points.at(-1);
  return (
    <svg viewBox="0 0 280 116" className="block w-full" aria-hidden>
      {targets.map((t, i) => (
        <g key={i}>
          <path d={`M0 ${y(t)}H252`} stroke="var(--up)" strokeWidth={1} strokeDasharray="3 5" opacity={0.55} />
          <text x={280} y={y(t) + 4} textAnchor="end" fill="var(--up)" fontSize={12} fontWeight={700}>
            T{i + 1}
          </text>
        </g>
      ))}
      <path d={`M0 ${y(entry)}H252`} stroke="var(--gold)" strokeWidth={1} />
      <path d={`M0 ${y(stop)}H252`} stroke="var(--down)" strokeWidth={1} />
      {points.length > 1 && (
        <>
          <path d={`${line}V116H14Z`} fill={won ? "var(--up)" : "var(--down)"} opacity={0.12} />
          <path d={line} pathLength={1} className="draw" fill="none" stroke={won ? "var(--up)" : "var(--down)"} strokeWidth={3} strokeLinejoin="round" />
        </>
      )}
      {points.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={i === points.length - 1 ? 5 : 3} fill="var(--fg)" />
      ))}
      {end && signal.status !== "stopped" && (
        <circle cx={end[0]} cy={end[1]} r={5} fill="none" stroke="var(--fg)">
          <animate attributeName="r" values="5;15" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0" dur="1.6s" repeatCount="indefinite" />
        </circle>
      )}
    </svg>
  );
}

function Track({ signal, copy }: { signal: FullSignal; copy: Copy }) {
  const reached = Math.max(0, ...signal.events.map((e) => (e.kind === "tp1" ? 1 : e.kind === "tp2" ? 2 : e.kind === "tp3" ? 3 : 0)));
  const stopped = signal.status === "stopped";
  return (
    <div className="mt-4">
      <div className="relative h-1.5 bg-white/12">
        <div className={`track-fill absolute inset-y-0 left-0 overflow-hidden ${stopped ? "bg-down" : "bg-gradient-to-r from-gold to-up"}`} style={{ width: stopped ? "100%" : `${Math.max(3, (reached / 3) * 100)}%` }} />
      </div>
      <dl className="mono mt-2 grid grid-cols-4 text-sm">
        {[[copy.card.entry, signal.entry], ...signal.targets.map((t, i) => [`TP${i + 1}`, t])].map(([label, value], i) => (
          <div key={label} className={i === 3 ? "text-right" : ""}>
            <dt className={i > 0 && i <= reached ? "font-bold text-up" : "text-muted"}>
              {label}
              {i > 0 && i <= reached && " ✓"}
            </dt>
            <dd className="font-semibold">{price(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Glass that tilts towards the cursor and catches the light. */
function Tilt({ children, className, onSeen }: { children: React.ReactNode; className: string; onSeen?: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = card.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.classList.add("in-view");
        onSeen?.();
        seen.disconnect();
      },
      { threshold: 0.35 },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [onSeen]);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = card.current;
    if (!el || !motionAllowed()) return;
    const box = el.getBoundingClientRect();
    const [x, y] = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
    el.style.setProperty("--sx", `${x * 100}%`);
    el.style.setProperty("--sy", `${y * 100}%`);
    el.style.setProperty("--shine", "1");
    el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 13}deg) rotateY(${(x - 0.5) * 15}deg) translateZ(14px)`;
  };
  const rest = () => {
    card.current?.style.setProperty("--shine", "0");
    card.current?.style.setProperty("transform", "none");
  };
  return (
    <div ref={card} onPointerMove={move} onPointerLeave={rest} onPointerUp={rest} onPointerCancel={rest} className={`transition-transform duration-200 ease-out ${className}`}>
      {children}
      <span className="card-shine" />
    </div>
  );
}

export function SignalCard({ signal, copy, example, education, locale }: { signal: Signal; copy: Copy; example: string; education: string; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const head = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-3xl font-black leading-none [font-stretch:80%]">{signal.coin}</span>
      <span className={`tag ${signal.direction === "long" ? "tag-up" : "tag-down"}`}>{signal.direction === "long" ? "▲ LONG" : "▼ SHORT"}</span>
      <span className="tag tag-plain">{signal.timeframe}</span>
      {signal.example && <span className="tag tag-example ml-auto">{example}</span>}
    </div>
  );
  if (signal.locked) {
    return (
      <Tilt className="glass flex h-full min-h-[25rem] flex-col p-5">
        {head}
        <div className="relative mt-4 flex-1 overflow-hidden">
          {/* Decoration only. The server never sends a locked signal's levels. */}
          <div aria-hidden className="absolute inset-0 grid content-around">
            {[70, 45, 85, 30, 60].map((w, i) => (
              <span key={i} className="h-3 bg-gradient-to-r from-gold/70 to-ember/20" style={{ width: `${w}%` } as CSSProperties} />
            ))}
          </div>
          <div className="frost absolute inset-0 grid content-end gap-2 p-5">
            <span className="tag w-fit bg-gradient-to-r from-[#ffe9a8] to-[#d99a1f] text-black">{copy.locked.badge}</span>
            <h3>{copy.locked.title}</h3>
            <p>{copy.locked.text}</p>
            <Link href={href(locale, "/pro")} className="link flex min-h-11 items-center">
              {copy.locked.button}
            </Link>
          </div>
        </div>
      </Tilt>
    );
  }
  const tone = signal.status === "stopped" ? "text-down" : signal.status === "waiting" ? "text-gold" : "text-up";
  return (
    <Tilt className="glass flex h-full min-h-[25rem] flex-col p-5">
      {head}
      <p className={`mt-3 flex items-center gap-2 text-lg font-extrabold ${tone}`}>
        <span aria-hidden className="relative flex size-2.5">
          {signal.closedAt === null && <span className="absolute inset-0 animate-ping rounded-full bg-current" />}
          <span className="size-2.5 rounded-full bg-current" />
        </span>
        {copy.status[signal.status]}
      </p>
      <div className="mt-3">
        <MiniChart signal={signal} />
      </div>
      <Track signal={signal} copy={copy} />
      <p className="mono mt-3 flex justify-between border-t border-rule pt-3 text-sm">
        <span className="font-bold text-[#ff7d93]">
          {copy.card.stop} {price(signal.currentStop ?? signal.stop)}
        </span>
        {!signal.example && <span className="text-muted">{copy.card.posted.replace("{time}", shortDate(signal.createdAt))}</span>}
      </p>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-auto flex min-h-11 items-center justify-between pt-2 text-left font-bold">
        {copy.card.reason}
        <span aria-hidden className={`text-xl text-gold transition-transform duration-300 ${open ? "rotate-45" : ""}`}>
          +
        </span>
      </button>
      <div className={`grid transition-[grid-template-rows] duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden" inert={!open}>
          <p>{signal.reason}</p>
          <p className="mt-2 text-sm text-muted">{education}</p>
        </div>
      </div>
    </Tilt>
  );
}

