"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { PatternCard } from "@/components/patterns/library";
import { SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import type { FullSignal } from "@/lib/contracts";
import { useLivePrice, useLiveState, useSeries, type SeriesState } from "@/lib/live-prices";
import { getSignals } from "@/lib/ui/api";
import { drawCandles } from "@/lib/ui/draw-candles";
import { fill } from "@/lib/ui/fill";
import type { HomeWords } from "@/lib/ui/home-words";
import { percent, rupees } from "@/lib/ui/i18n";
import { wipeOutPrice } from "@/lib/ui/money";
import { motionAllowed } from "@/lib/ui/motion";
import { isOpen } from "@/lib/ui/signals";

type Words = HomeWords["board"];
const price = (n: number, digits?: number) => n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits ?? 8 });

const TONE = { up: "#19f58c", gold: "#ffc53d", down: "#ff4a68" };

/** The newest signal that is not locked, as five sheets of glass. Touch a price to hear what happens there. */
export function SignalRoom({ board, w }: { board: BoardCopy; w: Words }) {
  const [signal, setSignal] = useState<FullSignal | null | undefined>();
  const [at, setAt] = useState<keyof Words["levels"]>("entry");
  useEffect(() => {
    let gone = false;
    getSignals({}).then(
      (r) => {
        const full = r.signals.filter((s): s is FullSignal => !s.locked && s.status !== "cancelled");
        if (!gone) setSignal(full.find(isOpen) ?? full[0] ?? null);
      },
      () => !gone && setSignal(null),
    );
    return () => {
      gone = true;
    };
  }, []);
  if (!signal) return <p className="min-h-72 text-lg text-muted">{signal === null ? w.noSignal : board.words.loading}</p>;
  const sheets = [
    { id: "tp3" as const, name: "TP3", value: Number(signal.targets[2]), tone: TONE.up },
    { id: "tp2" as const, name: "TP2", value: Number(signal.targets[1]), tone: TONE.up },
    { id: "tp1" as const, name: "TP1", value: Number(signal.targets[0]), tone: TONE.up },
    { id: "entry" as const, name: board.names.entry, value: Number(signal.entry), tone: TONE.gold },
    { id: "stop" as const, name: board.names.stop, value: Number(signal.stop), tone: TONE.down },
  ].sort((a, b) => b.value - a.value);
  const y = (i: number) => 58 + i * 66;
  const spot = (id: string) => y(sheets.findIndex((s) => s.id === id));
  return (
    <div className="grid h-full items-center gap-x-8 gap-y-4 lg:grid-cols-[1fr_1.55fr]">
      <div className="max-lg:order-2">
        <SignalHead signal={signal} copy={board} big />
        <div className="mt-3">
          <StatusLine signal={signal} copy={board} />
        </div>
        <p className="mt-5 min-h-24 max-w-[30ch] border-l-4 border-[var(--tone)] pl-4 text-lg font-semibold" style={{ "--tone": sheets.find((s) => s.id === at)!.tone } as CSSProperties} aria-live="polite">
          {w.levels[at]}
        </p>
      </div>
      <div className="relative mx-auto w-full max-w-[34rem]">
        <svg viewBox="0 0 520 380" aria-hidden className="block w-full overflow-visible">
          <defs>
            <linearGradient id="beam-up" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={TONE.up} stopOpacity=".95" />
              <stop offset="1" stopColor={TONE.gold} stopOpacity=".9" />
            </linearGradient>
          </defs>
          {[...sheets].reverse().map((s, k) => {
            const i = sheets.length - 1 - k;
            const on = s.id === at;
            return (
              <g key={s.id} className="glass-sheet" style={{ "--i": k } as CSSProperties}>
                {i < sheets.length - 1 && <rect x={181} y={y(i)} width={18} height={66} fill={[s.id, sheets[i + 1].id].includes("stop") ? TONE.down : "url(#beam-up)"} opacity={0.75} />}
                <path d={`M20 ${y(i)} 190 ${y(i) - 46} 360 ${y(i)} 190 ${y(i) + 46}z`} fill={s.tone} fillOpacity={on ? 0.5 : 0.13} stroke={s.tone} strokeWidth={on ? 3 : 1.5} style={{ transition: "fill-opacity .25s", filter: on ? `drop-shadow(0 0 18px ${s.tone})` : undefined }} />
                <path d={`M360 ${y(i)}H392`} stroke={s.tone} strokeWidth={on ? 3 : 1.5} />
              </g>
            );
          })}
          <circle cx={190} cy={spot(at)} r={9} fill="#fff" style={{ transition: "cy .4s cubic-bezier(.3,.8,.2,1)", filter: "drop-shadow(0 0 12px #fff)" }} />
        </svg>
        {sheets.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={at === s.id}
            onClick={() => setAt(s.id)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setAt(s.id)}
            onFocus={() => setAt(s.id)}
            className="num absolute right-0 flex h-9 w-[25%] -translate-y-1/2 flex-col justify-center pl-1 text-left leading-none sm:h-11 sm:leading-tight"
            style={{ top: `${(y(i) / 380) * 100}%` }}
          >
            <span className="text-sm font-bold" style={{ color: s.tone === TONE.down ? "var(--down-text)" : s.tone }}>
              {s.name}
            </span>
            <span className={`text-base leading-none sm:text-lg sm:leading-tight ${at === s.id ? "font-bold" : ""}`}>{price(s.value)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const VIRTUAL = 1000;
const SHOWN = 72;
/** One practice trade at the real price, on the real chart. Nothing is saved; the full screen does that. */
export function PaperRoom({ on, w }: { on: boolean; w: Words["paper"] }) {
  return on ? <PaperLive w={w} /> : null;
}
function PaperLive({ w }: { w: Words["paper"] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<SeriesState | null>(null);
  const [trade, setTrade] = useState<{ side: 1 | -1; price: number } | null>(null);
  const paint = () => canvas.current && last.current && drawCandles(canvas.current, last.current.candles, SHOWN, trade?.price ?? null);
  const { empty } = useSeries("BTCUSDT", "1m", (s) => {
    last.current = s;
    paint();
  });
  useEffect(() => void paint());
  const tick = useLivePrice("BTCUSDT", true);
  const { status } = useLiveState();
  const live = status === "live" && tick !== null;
  const raw = trade && tick ? (tick.price / trade.price - 1) * trade.side : 0;
  // Less than half a cent is shown as plain 0.00, without a sign.
  const change = Math.abs(raw * VIRTUAL) < 0.005 ? 0 : raw;
  return (
    <div className="flex h-full flex-col">
      <div className="num mt-3 flex flex-wrap items-baseline gap-x-4">
        <strong className="text-2xl">BTC</strong>
        <span className="display text-5xl [text-shadow:0_2px_18px_#000] xl:text-6xl">{tick ? price(tick.price, 2) : "..."}</span>
        <span className={`flex items-center gap-2 text-lg font-semibold ${live ? "text-up" : "text-muted"}`}>
          {live && <span aria-hidden className="live-dot" />}
          {live ? w.live : tick ? w.last : w.wait}
        </span>
      </div>
      <canvas ref={canvas} aria-hidden className={`my-4 block h-0 min-h-52 w-full grow transition-opacity duration-700 ${empty ? "opacity-0" : ""}`} />
      <div className="flex min-h-20 flex-wrap items-center justify-between gap-x-8 gap-y-3 bg-black/70 p-4">
        {trade ? (
          <>
            <div className="num">
              <p className={`display text-4xl ${change > 0 ? "text-up" : change < 0 ? "text-[var(--down-text)]" : ""}`}>
                {change > 0 ? "+" : change < 0 ? "−" : ""}
                {price(Math.abs(change * VIRTUAL), 2)} USDT
              </p>
              <p className="text-base">
                {w.result}. {trade.side === 1 ? "Long" : "Short"}. {fill(w.in, { price: price(trade.price, 2) })}
              </p>
            </div>
            <button type="button" className="btn btn-line" onClick={() => setTrade(null)}>
              {w.again}
            </button>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold">{w.start}</p>
            <div className="grid grid-cols-2 gap-2 max-sm:w-full sm:w-80">
              {([1, -1] as const).map((side) => (
                <button key={side} type="button" disabled={!tick} onClick={() => tick && setTrade({ side, price: tick.price })} className={`min-h-13 text-xl font-bold text-black disabled:opacity-50 ${side === 1 ? "bg-up" : "bg-down"}`}>
                  {side === 1 ? "▲ Long" : "▼ Short"}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const DEPTH = [-24, -18, -12, -6, 0, 6, 12, 18, 24];
/** A pattern with real depth. It turns by itself until someone takes hold of it. */
export function PatternRoom({ on, patterns, w }: { on: boolean; patterns: PatternCard[]; w: Words }) {
  const [at, setAt] = useState(0);
  const [turn, setTurn] = useState(-32);
  const [mine, setMine] = useState(false);
  const grab = useRef<number | null>(null);
  useEffect(() => {
    if (!on || mine || !motionAllowed()) return;
    let frame = 0;
    const from = performance.now();
    const loop = (now: number) => {
      setTurn(-32 * Math.cos((now - from) / 2600));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [on, mine]);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    grab.current = e.clientX;
    setMine(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (grab.current === null) return;
    const by = (e.clientX - grab.current) * 0.4;
    grab.current = e.clientX;
    setTurn((old) => Math.max(-75, Math.min(75, old + by)));
  };
  const drop = () => void (grab.current = null);
  const p = patterns[at];
  return (
    <div className="flex h-full flex-col">
      <div className="pattern-hall min-h-64 flex-1 cursor-grab touch-pan-y select-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
        <div aria-hidden className="pattern-solid" style={{ transform: `rotateX(9deg) rotateY(${turn.toFixed(1)}deg)` }}>
          {DEPTH.map((z) => (
            <svg key={z} viewBox="0 0 160 90" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" style={{ transform: `translateZ(${z}px)`, filter: z === 24 ? undefined : `brightness(${0.32 + (z + 24) / 160})` }}>
              <path d={p.up} fill="var(--up)" />
              <path d={p.down} fill="var(--down)" />
              {z === 24 && <path d={p.lines} stroke="var(--gold)" strokeWidth={3} fill="none" vectorEffect="non-scaling-stroke" />}
            </svg>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-4">
        <span className="shrink-0 font-semibold">{w.turn}</span>
        <input
          type="range"
          min={-75}
          max={75}
          value={Math.round(turn)}
          onChange={(e) => {
            setMine(true);
            setTurn(+e.target.value);
          }}
          className="slider w-full"
        />
      </label>
      <div role="group" className="mt-3 flex flex-wrap gap-2">
        {patterns.map((x, i) => (
          <button key={x.slug} type="button" className="chip" aria-pressed={i === at} onClick={() => setAt(i)}>
            {x.name}
          </button>
        ))}
      </div>
    </div>
  );
}

const ROUNDS = [
  { open: 100, close: 108, high: 111, low: 97 },
  { open: 106, close: 98, high: 109, low: 95 },
  { open: 98, close: 101, high: 112, low: 96 },
  { open: 103, close: 101, high: 105, low: 88 },
  { open: 96, close: 109, high: 110, low: 95 },
];
/** Five grey candles. Say which way each one closed and it lights up. */
export function AcademyRoom({ w }: { w: Words["quiz"] }) {
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState<boolean | null>(null);
  const [marks, setMarks] = useState<boolean[]>([]);
  const c = ROUNDS[round];
  const up = c.close > c.open;
  const right = said === up;
  const over = marks.length === ROUNDS.length;
  const answer = (v: boolean) => {
    setSaid(v);
    setMarks((m) => [...m, v === up]);
  };
  const next = () => {
    setSaid(null);
    setRound(over ? 0 : round + 1);
    if (over) setMarks([]);
  };
  const y = (p: number) => 20 + ((113 - p) / 26) * 270;
  const [top, bottom] = [y(Math.max(c.open, c.close)), y(Math.min(c.open, c.close))];
  const tone = said === null ? "#8d8f9c" : up ? TONE.up : TONE.down;
  const side = `color-mix(in oklab, ${tone} 55%, #000)`;
  const face = { fill: tone, transition: "fill .35s" };
  return (
    <div className="grid h-full items-center gap-x-10 gap-y-4 lg:grid-cols-[1.1fr_1fr]">
      <svg viewBox="0 0 380 310" role="img" aria-label={`${w.open} ${c.open}, ${w.close} ${c.close}`} className="mx-auto w-full max-w-[27rem] overflow-visible" style={{ filter: said === null ? undefined : `drop-shadow(0 0 34px color-mix(in oklab, ${tone} 60%, transparent))` }}>
        <rect x={185} y={y(c.high)} width={9} height={y(c.low) - y(c.high)} style={face} />
        <path d={`M235 ${top} 259 ${top - 16}V${bottom - 16}L235 ${bottom}z`} fill={side} style={{ transition: "fill .35s" }} />
        <path d={`M145 ${top} 169 ${top - 16}H259L235 ${top}z`} fill={`color-mix(in oklab, ${tone} 75%, #fff)`} style={{ transition: "fill .35s" }} />
        <rect x={145} y={top} width={90} height={bottom - top} style={face} />
        {(
          [
            [w.open, c.open, 0],
            [w.close, c.close, 1],
          ] as const
        ).map(([name, v, right]) => (
          <g key={name} className="num" fill="#fff" fontWeight={700} fontSize={21}>
            <path d={right ? `M262 ${y(v)}H292` : `M118 ${y(v)}H142`} stroke="#fff" strokeWidth={2} strokeDasharray="4 4" />
            <text x={right ? 298 : 112} y={y(v) - 3} textAnchor={right ? "start" : "end"}>
              {name}
            </text>
            <text x={right ? 298 : 112} y={y(v) + 19} textAnchor={right ? "start" : "end"}>
              {v}
            </text>
          </g>
        ))}
      </svg>
      <div>
        <p className="display min-h-[3.2em] text-3xl leading-tight xl:text-4xl" aria-live="polite">
          {said === null ? w.ask : over ? fill(w.end, { n: marks.filter(Boolean).length }) : right ? (up ? w.yesUp : w.yesDown) : fill(w.no, { open: c.open, close: c.close })}
        </p>
        <div className="mt-5 grid min-h-13 grid-cols-2 gap-2">
          {said === null ? (
            <>
              <button type="button" onClick={() => answer(true)} className="min-h-13 bg-up text-xl font-bold text-black">
                ▲ {w.up}
              </button>
              <button type="button" onClick={() => answer(false)} className="min-h-13 bg-down text-xl font-bold text-black">
                ▼ {w.down}
              </button>
            </>
          ) : (
            <button type="button" onClick={next} className="btn btn-line col-span-2">
              {over ? w.again : w.next}
            </button>
          )}
        </div>
        <div aria-hidden className="mt-6 flex items-end gap-3">
          {ROUNDS.map((r, i) => (
            <span key={i} className="w-5 transition-colors duration-300" style={{ height: `${1.6 + i * 0.55}rem`, background: i < marks.length ? (marks[i] ? TONE.gold : "#6b6d78") : "rgb(255 255 255 / 0.14)" }} />
          ))}
        </div>
      </div>
    </div>
  );
}

const MARGIN = 5000;
const point = (deg: number, r: number) => [240 + r * Math.cos((deg * Math.PI) / 180), 230 + r * Math.sin((deg * Math.PI) / 180)].map((n) => n.toFixed(1)).join(" ");
const arc = (from: number, to: number, r: number) => `M${point(from, r)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to, r)}`;
/** A speedometer for leverage: the faster you go, the smaller the bump that throws you out. */
export function ToolsRoom({ w }: { w: Words }) {
  const [x, setX] = useState(5);
  const fall = 1 - (wipeOutPrice(100, x, "long") ?? 0) / 100;
  const deg = (v: number) => -200 + ((v - 1) / 49) * 220;
  return (
    <div className="grid h-full items-center gap-x-8 gap-y-3 lg:grid-cols-[1.35fr_1fr]">
      <svg viewBox="0 0 480 330" aria-hidden className="mx-auto w-full max-w-[34rem] overflow-visible">
        <path d={arc(-200, 20, 190)} stroke="rgb(255 255 255 / 0.13)" strokeWidth={30} fill="none" />
        {(
          [
            [1, 5, TONE.up],
            [5, 15, TONE.gold],
            [15, 50, TONE.down],
          ] as const
        ).map(([a, b, tone]) => x > a && <path key={a} d={arc(deg(a), deg(Math.min(b, x)), 190)} stroke={tone} strokeWidth={30} fill="none" style={{ filter: `drop-shadow(0 0 12px ${tone})` }} />)}
        {[1, 5, 10, 20, 30, 40, 50].map((v) => (
          <g key={v}>
            <path d={`M${point(deg(v), 164)}L${point(deg(v), 150)}`} stroke="#fff" strokeWidth={3} />
            <text x={point(deg(v), 128).split(" ")[0]} y={point(deg(v), 128).split(" ")[1]} fill="#fff" fontSize={19} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
              {v}
            </text>
          </g>
        ))}
        <g style={{ transform: `rotate(${deg(x)}deg)`, transformOrigin: "240px 230px", transition: "transform .3s cubic-bezier(.3,1.500,.5,1)" }}>
          <path d="M226 223 400 230 226 237z" fill="#fff" />
        </g>
        <circle cx={240} cy={230} r={17} fill="#fff" />
        <text x={240} y={312} fill="#fff" className="display num" fontSize={66} textAnchor="middle">
          {x}x
        </text>
      </svg>
      <div>
        <p className="display num text-3xl leading-tight xl:text-4xl" aria-live="polite">
          {fill(w.wipe, { move: percent(fall, 1) })}
        </p>
        <p className="num mt-4 text-lg">{fill(w.size, { mine: rupees(MARGIN), trade: rupees(MARGIN * x) })}</p>
        <label className="mt-6 block font-semibold">
          {w.dial}
          <input type="range" min={2} max={50} value={x} onChange={(e) => setX(+e.target.value)} className="slider mt-2 w-full" />
        </label>
      </div>
    </div>
  );
}

const RINGS = [
  { r: 150, start: 140, width: 26 },
  { r: 114, start: -95, width: 22 },
  { r: 82, start: 60, width: 18 },
];
/** A vault with three rings. Line them up to see the price. */
export function ProRoom({ w, rows, price: cost }: { w: Words["vault"]; rows: { name: string; pro: string }[]; price: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid h-full items-center gap-x-10 gap-y-6 lg:grid-cols-[1fr_1.1fr]">
      <button type="button" aria-pressed={open} onClick={() => setOpen(!open)} className="vault mx-auto w-full max-w-[23rem]">
        <svg viewBox="-180 -180 360 360" aria-hidden className="block w-full overflow-visible">
          <circle r={172} fill="#1a1206" stroke="var(--gold)" strokeWidth={3} />
          {RINGS.map((k, i) => (
            <g key={k.r} style={{ transform: `rotate(${open ? 0 : k.start}deg)`, transition: `transform ${0.9 + i * 0.25}s cubic-bezier(.4,0,.1,1)` }}>
              <circle r={k.r} fill="none" stroke={["#8a5a12", "#c58a1c", "#ffc53d"][i]} strokeWidth={k.width} strokeDasharray={`${2 * Math.PI * k.r * 0.9} ${2 * Math.PI * k.r * 0.1}`} strokeDashoffset={-2 * Math.PI * k.r * 0.8} />
              {Array.from({ length: 24 }, (_, n) => (
                <path key={n} d={`M0 ${-k.r - k.width * 0.32}V${-k.r + k.width * 0.32}`} transform={`rotate(${n * 15})`} stroke="#1a1206" strokeWidth={2} opacity={0.5} />
              ))}
            </g>
          ))}
          <g fill={open ? "#fff3cf" : "var(--gold)"} style={{ transition: "fill .5s", filter: open ? "drop-shadow(0 0 26px var(--gold))" : undefined }}>
            <rect x={-3} y={-48} width={6} height={96} />
            <rect x={-19} y={-28} width={38} height={54} />
          </g>
        </svg>
        <span className="display num mt-3 block text-center text-2xl text-gold" aria-live="polite">
          {open ? cost : w.turn}
        </span>
      </button>
      <ul>
        {rows.map((r) => (
          <li key={r.name} className="flex items-baseline justify-between gap-6 border-b border-gold/30 py-3 text-lg">
            <span className="font-bold">{r.name}</span>
            <span className="text-right text-gold">{r.pro}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
