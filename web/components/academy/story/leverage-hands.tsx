"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { fill } from "@/lib/ui/fill";
import type { LeverageWords } from "@/lib/ui/stories/leverage";
import { walkThrough } from "@/lib/ui/walk";
import { candlePath } from "../kit/frame";
import { candles, draw, H, lines, OUT, priceAt, W, xOf, yOf } from "./day-chart";

const inr = (n: number) => `₹${Math.round(Math.abs(n)).toLocaleString("en-IN")}`;
const sign = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "");
const round = (n: number) => +n.toFixed(n < 10 && n % 1 ? 1 : 0);

/** Price on the short arm, your money on the arm that is twenty times as long. The slopes are true. */
export function Lever({ w }: { w: LeverageWords["lever"] }) {
  const [move, setMove] = useState(-1);
  const money = move * 1000;
  const lift = move * 24;
  const color = move < 0 ? "var(--down-text)" : move ? "var(--up)" : "#f6f1e8";
  return (
    <figure className="lever">
      <div className="lever-sums num">
        <p>
          {w.price}
          <b>
            {sign(move)}
            {Math.abs(move)}%
          </b>
        </p>
        <p>
          {w.money}
          <b style={{ color }}>
            {sign(move)}
            {inr(money)}
          </b>
        </p>
      </div>
      <svg viewBox="0 0 640 270" role="img" aria-label={w.alt}>
        <path d="M626 15V255M618 15h8M618 135h8M618 255h8" stroke="#fff" strokeOpacity={0.35} fill="none" />
        <path d={`M40 135L600 135L600 ${135 - lift}L40 135`} fill={color} opacity={0.16} />
        <path d="M12 135H600" stroke="#fff" strokeOpacity={0.3} strokeDasharray="3 6" />
        <path d="M40 137L27 172H53Z" fill="none" stroke="var(--gold)" strokeWidth={2} />
        <path d={`M12 ${135 + lift / 20}L600 ${135 - lift}`} stroke="#f6f1e8" strokeWidth={4} strokeLinecap="round" />
        <circle cx={12} cy={135 + lift / 20} r={6} fill="var(--gold)" />
        <circle cx={600} cy={135 - lift} r={11} fill={color} />
      </svg>
      <p className="lever-left num" aria-hidden>
        {w.left} <b>{inr(5000 + money)}</b>
      </p>
      <label className="pull">
        <span>{w.hand}</span>
        <input type="range" min={-5} max={5} step={0.5} value={move} aria-valuetext={`${w.price} ${move}%. ${w.money} ${sign(move)}${inr(money)}`} onChange={(e) => setMove(+e.target.value)} className="slider slider-big w-full" />
      </label>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}

const STOPS = [5, 10, 20, 25, 50];
const CRACKS = "M0 0 90 70 150 60 260 170M90 70 70 170 120 260M150 60 210 0M260 170 330 160 420 250M260 170 230 280M1000 0 920 60 900 150 780 210M900 150 960 240M780 210 700 190M780 210 800 320M1000 600 930 520 850 540 760 430M930 520 940 410M850 540 830 600M0 600 80 510 190 500 270 410M80 510 60 420M190 500 230 590";
/** Made-up prices before now. One percent is as high here as it is in the tank. */
const LINE = 26;
const past = walkThrough([113, 108, 110.5, 104.5, 107, 102, 103.6, 100], 5, 6);
const pastY = (p: number) => LINE - (p - 100) * 1.36;
const drawPast = (up: boolean) => past.map((c, i) => (c.close >= c.open === up ? candlePath(8 + i * 17, 10, 0.12, { high: pastY(c.high), low: pastY(Math.max(99.6, c.low)), open: pastY(c.open), close: pastY(c.close) }) : "")).join("");
const [pastUp, pastDown] = [drawPast(true), drawPast(false)];

/** The part below the price is a tank. More leverage, and the red rises to the price. */
export function Dial({ w }: { w: LeverageWords["dial"] }) {
  const [x, setX] = useState(5);
  const fall = 100 / x;
  return (
    <figure className="dial" style={{ "--heat": x / 50 } as CSSProperties}>
      <div className="dial-tank" role="img" aria-label={w.alt}>
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden className="dial-chart">
          <path d={pastUp} fill="var(--up)" />
          <path d={pastDown} fill="var(--down)" />
        </svg>
        <div className="dial-tide" style={{ transform: `translateY(${Math.min(50, fall) * 1.36}%)` }}>
          <span className="dial-wave" />
          <span className="dial-wave dial-wave-2" />
        </div>
        <svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden className="dial-cracks" style={{ opacity: Math.max(0, (x - 15) / 35) }}>
          <path d={CRACKS} vectorEffect="non-scaling-stroke" />
        </svg>
        <p className="dial-price num" aria-hidden>
          {w.price}
        </p>
        <p className="dial-red" aria-hidden>
          {w.red}
        </p>
        <p className="dial-big num shell" aria-hidden>
          <b>{x}x</b>
        </p>
      </div>
      <div className="shell dial-hand">
        <p className="dial-says num" aria-live="polite">
          {fill(w.falls, { n: round(fall) })}
        </p>
        <label className="pull">
          <span>
            {w.hand} <b className="num">{x}x</b>
          </span>
          <input type="range" min={2} max={50} value={x} aria-valuetext={`${x}x. ${fill(w.falls, { n: round(fall) })}`} onChange={(e) => setX(+e.target.value)} className="slider slider-big w-full" />
        </label>
        <div className="picks num" role="group" aria-label={w.hand}>
          {STOPS.map((s) => (
            <button key={s} type="button" aria-pressed={s === x} onClick={() => setX(s)}>
              {s}x <small>{100 / s}%</small>
            </button>
          ))}
        </div>
        <figcaption>
          <strong>{w.end}</strong> {w.why}
        </figcaption>
      </div>
    </figure>
  );
}

/** Real counts. `hit` follows STOPS: 5x, 10x, 20x, 25x, 50x. */
export interface DayView {
  total: number;
  hit: number[];
}

/** Every counted day is one square. */
export function Days({ w, views }: { w: LeverageWords["days"]; views: DayView[] }) {
  const [at, setAt] = useState(2);
  const [view, setView] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { total, hit } = views[view];
  const n = hit[at];
  const ratio = total / n;
  const says = n === 0 ? w.none : ratio >= 2.8 ? fill(w.one, { n: Math.round(ratio) }) : fill(w.share, { n: Math.round(100 / ratio) });
  useEffect(() => {
    const c = canvas.current!;
    const pen = c.getContext("2d");
    if (!pen) return;
    const paint = () => {
      const dpr = Math.min(2, devicePixelRatio);
      const [cw, ch] = [c.clientWidth, c.clientHeight];
      [c.width, c.height] = [cw * dpr, ch * dpr];
      c.style.background = "none";
      pen.scale(dpr, dpr);
      const side = Math.sqrt((cw * ch) / total);
      const cols = Math.ceil(cw / side);
      const rows = Math.ceil(total / cols);
      const [sw, sh] = [cw / cols, Math.min(cw / cols, ch / rows)];
      for (let i = 0; i < total; i++) {
        pen.fillStyle = i < n ? "#e34c66" : "#2a2e3a";
        pen.fillRect((i % cols) * sw, Math.floor(i / cols) * sh, sw * 0.72, sh * 0.72);
      }
    };
    paint();
    const eye = new ResizeObserver(paint);
    eye.observe(c);
    return () => eye.disconnect();
  }, [n, total]);
  return (
    <figure className="days">
      <div className="picks num" role="group" aria-label={w.hand}>
        {STOPS.map((s, i) => (
          <button key={s} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
            {s}x
          </button>
        ))}
      </div>
      <p className="days-says num" aria-live="polite">
        <b>{n.toLocaleString("en-IN")}</b> <span>{fill(w.of, { n: total.toLocaleString("en-IN") })}</span> <strong>{says}</strong>
      </p>
      <canvas ref={canvas} role="img" aria-label={w.alt} style={{ background: `linear-gradient(#e34c66 ${(n / total) * 100}%, #2a2e3a 0)` }} />
      <div className="picks picks-words" role="group" aria-label={w.which}>
        {w.views.map((v, i) => (
          <button key={v} type="button" aria-pressed={i === view} onClick={() => setView(i)}>
            {v}
          </button>
        ))}
      </div>
      <p className="days-note">{fill(w.sorted, { from: view === 2 ? "1 January 2024" : "17 August 2017" })}</p>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}

/** The first day again, now with what came after. */
export function After({ w }: { w: LeverageWords["after"] }) {
  const [t, setT] = useState(0);
  const till = OUT + (candles.length - OUT) * t;
  const price = priceAt(till);
  return (
    <figure className="after" data-done={t === 1}>
      <div className="after-chart" role="img" aria-label={w.alt}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
          <path d={lines} stroke="#fff" strokeOpacity={0.07} vectorEffect="non-scaling-stroke" />
          <path d={`M0 ${yOf(95)}H${W}`} stroke="var(--down)" strokeWidth={2} strokeDasharray="5 6" vectorEffect="non-scaling-stroke" />
          <path d={draw(true, till)} fill="var(--up)" />
          <path d={draw(false, till)} fill="var(--down)" />
        </svg>
        <span className="num day-dot" aria-hidden style={{ left: `${(xOf(till - 0.5) / W) * 100}%`, top: `${(yOf(price) / H) * 100}%` }}>
          ₹{t === 1 ? "104.50" : +price.toFixed(1)}
        </span>
      </div>
      <label className="pull">
        <span>{w.hand}</span>
        <input type="range" min={0} max={1} step={0.01} value={t} aria-valuetext={`₹${price.toFixed(1)}`} onChange={(e) => setT(+e.target.value)} className="slider slider-big w-full" />
      </label>
      <div className="after-two num" aria-live="polite">
        <p>
          {w.with} <b>₹0</b> <small>{w.gone}</small>
        </p>
        <p>
          {w.without} <b>{inr(price * 50)}</b> <small>{w.still}</small>
        </p>
      </div>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}

/** Squares true to size: your money, the trade, and the costs. */
export function Shadow({ w }: { w: LeverageWords["shadow"] }) {
  const [x, setX] = useState(1);
  const trade = 5000 * x;
  const cost = trade * 0.003;
  const side = (sum: number) => Math.sqrt(sum / 100_000) * 300;
  return (
    <figure className="shadow">
      <svg viewBox="0 0 400 304" preserveAspectRatio="xMinYMid meet" role="img" aria-label={w.alt}>
        <path d="M2 2H302V302H2Z" fill="none" stroke="#fff" strokeOpacity={0.35} strokeDasharray="3 7" />
        {x < 18 && (
          <text x={292} y={26} textAnchor="end" fontSize={17} fill="#fff" fillOpacity={0.7}>
            20x
          </text>
        )}
        <rect x={2} y={302 - side(trade)} width={side(trade)} height={side(trade)} fill="rgb(255 197 61 / 0.1)" stroke="var(--gold)" strokeWidth={1.6} />
        <rect x={2} y={302 - side(5000)} width={side(5000)} height={side(5000)} fill="#ece7dc" />
        <rect x={2 + side(5000) - side(cost)} y={302 - side(cost)} width={side(cost)} height={side(cost)} fill="var(--down)" />
      </svg>
      <div>
        <dl className="num" aria-live="polite">
          <div data-ink="own">
            <dt>{w.own}</dt>
            <dd>₹5,000</dd>
          </div>
          <div data-ink="trade">
            <dt>{w.trade}</dt>
            <dd>{inr(trade)}</dd>
          </div>
          <div data-ink="cost">
            <dt>{w.cost}</dt>
            <dd>{inr(cost)}</dd>
          </div>
        </dl>
        <p className="shadow-share num">{fill(w.share, { n: round(cost / 50) })}</p>
        <label className="pull">
          <span>
            {w.hand} <b className="num">{x}x</b>
          </span>
          <input type="range" min={1} max={20} value={x} aria-valuetext={`${x}x. ${w.cost} ${inr(cost)}`} onChange={(e) => setX(+e.target.value)} className="slider slider-big w-full" />
        </label>
      </div>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}

const ruler = (p: number) => ((101 - p) / 10) * 100;

/** A stop below the price where the app closes the trade does nothing. You move it to where it works. */
export function StopLine({ w }: { w: LeverageWords["stop"] }) {
  const [stop, setStop] = useState(94);
  const box = useRef<HTMLDivElement>(null);
  const works = stop > 95;
  const pull = (e: PointerEvent) => {
    if (!e.buttons) return;
    const b = box.current!.getBoundingClientRect();
    setStop(Math.min(99, Math.max(92, Math.round((101 - ((e.clientY - b.top) / b.height) * 10) * 2) / 2)));
  };
  return (
    <figure className="stopper" data-works={works}>
      <div ref={box} className="stopper-box num" role="img" aria-label={w.alt}>
        <i className="stopper-red" style={{ top: `${ruler(95)}%` }} />
        <p style={{ top: `${ruler(100)}%` }} data-ink="in">
          {w.in}
        </p>
        <p style={{ top: `${ruler(95)}%` }} data-ink="wall">
          {w.wall}
        </p>
        <b className="stopper-line" style={{ top: `${ruler(stop)}%` }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pull(e); }} onPointerMove={pull}>
          <span>↕</span> Stop ₹{stop}
        </b>
      </div>
      <div>
        <p className="stopper-says" aria-live="polite">
          {works ? w.good : w.late} <b className="num">{works ? inr(5000 - (100 - stop) * 1000) : "₹0"}</b>
        </p>
        <label className="pull">
          <span>
            {w.hand} <b className="num">₹{stop}</b>
          </span>
          <input type="range" min={92} max={99} step={0.5} value={stop} aria-valuetext={`₹${stop}. ${works ? w.good : w.late}`} onChange={(e) => setStop(+e.target.value)} className="slider slider-big w-full" />
        </label>
      </div>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}
