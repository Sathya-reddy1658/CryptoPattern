"use client";

import { useState, type CSSProperties } from "react";
import { fill } from "@/lib/ui/fill";
import type { CoinWords } from "@/lib/ui/stories/coins";
import { takeFocus } from "./use-hold";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const paise = (p: number) => `₹${p < 10 ? p.toFixed(2) : Math.round(p)}`;
/** Equal steps of the hand multiply the price, so ₹0.50 to ₹100 fits under a finger. Every sum uses the price as it is shown. */
const priceOf = (t: number) => {
  const p = t >= 1 ? 100 : 0.5 * 200 ** t;
  return p < 10 ? Math.round(p * 100) / 100 : Math.round(p);
};

/** The opening: your cousin dreams, and you pull the price to where he wants it. */
export function Chat({ w, name }: { w: CoinWords["chat"]; name: string }) {
  const [t, setT] = useState(0);
  const [done, setDone] = useState(false);
  const price = priceOf(t);
  const pull = (v: number) => {
    setT(v);
    if (v >= 0.995 && !done) {
      setDone(true);
      navigator.vibrate?.(30);
    }
  };
  return (
    <section className="open chat" id="top" data-stage={done ? "asked" : "wait"} style={{ "--t": t } as CSSProperties}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="chat-who">{w.who}</p>
        {w.says.map((s) => (
          <p key={s} className="bubble">
            {s}
          </p>
        ))}
      </div>
      <div className="chat-dream num shell" role="group" aria-label={w.alt}>
        <p>
          {w.price} <b>{paise(price)}</b>
        </p>
        <p className="chat-sum">
          {w.yours} <b>{inr(16_000 * price)}</b>
        </p>
        <p className="chat-note">{w.dream}</p>
      </div>
      <div className="open-hand shell">
        <div className="open-then" aria-live="polite">
          <p className="open-ask">{w.ask}</p>
        </div>
        {done ? (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        ) : (
          <label className="pull needs-hand">
            <span>{w.hand}</span>
            <input type="range" min={0} max={1} step={0.005} value={t} aria-valuetext={`${paise(price)}. ${w.yours} ${inr(16_000 * price)}`} onChange={(e) => pull(+e.target.value)} className="slider slider-big w-full" />
          </label>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

const NODES = [[60, 18], [104, 34], [112, 78], [72, 104], [24, 88], [14, 42], [62, 60]];
const web = NODES.slice(0, 6).map(([x, y], i) => `M${x} ${y}L${NODES[(i + 1) % 6].join(" ")}M${x} ${y}L62 60`).join("");
const pictures = [
  <g key="network">
    <path d={web} className="thread" />
    {NODES.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={i === 6 ? 9 : 6} className="node" style={{ transitionDelay: `${i * 0.11}s` }} />
    ))}
  </g>,
  <g key="token">
    <path d="M8 96L62 76L116 96L62 116ZM35 86L89 106M89 86L35 106" className="thread" />
    <path d="M62 24L88 36V66L62 78L36 66V36ZM36 36L62 48L88 36M62 48V78" className="token" />
  </g>,
  <g key="stable">
    <path d="M4 40H120" className="dash" />
    <path d="M4 40H120" className="calm" />
    <path d="M4 40C40 40 62 36 74 48S92 104 120 112" className="bent" />
  </g>,
  <g key="meme">
    <path d="M4 104H120" className="dash" />
    <path d="M4 102C44 102 58 98 70 60S86 14 92 14S112 60 120 100" className="spike" pathLength={1} />
  </g>,
];

/** Four kinds of coins, each drawn as what it stands on. One button takes that away. */
export function Boxes({ w }: { w: CoinWords["boxes"] }) {
  const [broken, setBroken] = useState(false);
  return (
    <figure className="boxes" data-broken={broken}>
      <ul aria-live="polite">
        {w.rows.map(([name, what, ruin], i) => (
          <li key={name}>
            <svg viewBox="0 0 124 124" aria-hidden>
              {pictures[i]}
            </svg>
            <div>
              <h3>{name}</h3>
              <p className="boxes-what">{what}</p>
              <p className="boxes-ruin">{ruin}</p>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="hold needs-hand" onClick={() => setBroken(!broken)}>
        {broken ? w.back : w.hand}
      </button>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}

/** The whole coin as a square, true to size: 200 times the price needs 200 times the area. */
export function Size({ w }: { w: CoinWords["size"] }) {
  const [t, setT] = useState(0);
  const price = priceOf(t);
  const times = price / 0.5;
  const side = Math.sqrt(times / 200) * 396;
  const crore = Math.round((price * 10_000) / 100) * 100;
  const whole = t >= 1 ? w.lakh : fill(w.crore, { n: crore.toLocaleString("en-IN") });
  return (
    <figure className="size">
      <div className="size-top num">
        <p>
          {w.hand} <b>{paise(price)}</b>
          <small>× {w.coins}</small>
        </p>
        <p>
          {w.whole} <b>{whole}</b>
          <small>{times > 1.05 ? fill(w.times, { n: Math.round(times) }) : w.now}</small>
        </p>
      </div>
      <svg viewBox="0 0 400 400" role="img" aria-label={w.alt}>
        <defs>
          <pattern id="size-grid" width={28} height={28} patternUnits="userSpaceOnUse" patternTransform="translate(2 398)">
            <path d="M0 0H28M0 0V28" stroke="#fff" strokeOpacity={0.13} fill="none" />
          </pattern>
        </defs>
        <rect x={2} y={398 - side} width={side} height={side} fill="rgb(255 197 61 / 0.14)" />
        <rect x={2} y={398 - side} width={side} height={side} fill="url(#size-grid)" stroke="var(--gold)" strokeWidth={2} />
        <rect x={2} y={370} width={28} height={28} fill="#f6f1e8" />
        <text x={36} y={391} fontSize={17} fontWeight={700} fill="#f6f1e8">
          {w.now}
        </text>
      </svg>
      <label className="pull">
        <span>
          {w.hand} <b className="num">{paise(price)}</b>
        </span>
        <input type="range" min={0} max={1} step={0.005} value={t} aria-valuetext={`${paise(price)}. ${w.whole} ${whole}`} onChange={(e) => setT(+e.target.value)} className="slider slider-big w-full" />
      </label>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}

/** New coins come out month by month. Yours stays one, and becomes a smaller part. */
export function Unlock({ w }: { w: CoinWords["unlock"] }) {
  const [month, setMonth] = useState(0);
  const out = 20 + Math.round((80 * month) / 24);
  return (
    <figure className="unlock">
      <div className="unlock-both">
        <div className="unlock-grid" role="img" aria-label={w.alt}>
          {Array.from({ length: 100 }, (_, i) => (
            <i key={i} data-is={i === 0 ? "yours" : i < 20 ? "first" : i < out ? "new" : "locked"} />
          ))}
        </div>
        <div>
          <p className="unlock-share num" aria-live="polite">
            {w.share} <b>{+(100 / out).toFixed(1)}%</b> {w.of}
          </p>
          <p className="num unlock-out">
            {w.out}: <strong>{out}</strong> / 100
          </p>
          <label className="pull">
            <span>
              {w.hand} <b className="num">{fill(w.month, { n: month })}</b>
            </span>
            <input type="range" min={0} max={24} value={month} aria-valuetext={`${fill(w.month, { n: month })}. ${w.out}: ${out}`} onChange={(e) => setMonth(+e.target.value)} className="slider slider-big w-full" />
          </label>
          <p className="open-tag">{w.tag}</p>
        </div>
      </div>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}

/** One swap: the coin changes, the bank sees nothing, and for tax it is a sale. */
export function Swap({ w }: { w: CoinWords["swap"] }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="swap" data-on={on}>
      <div className="swap-road" role="img" aria-label={w.alt}>
        <span>{w.coin}</span>
        <svg viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden>
          <path d="M0 30H300" stroke="#fff" strokeOpacity={0.25} strokeDasharray="4 7" vectorEffect="non-scaling-stroke" />
        </svg>
        <i aria-hidden />
        <span>{w.usdt}</span>
      </div>
      <dl className="num" aria-live="polite">
        <div>
          <dt>{w.bank}</dt>
          <dd>₹0</dd>
        </div>
        <div data-hot>
          <dt>{w.tax}</dt>
          <dd>{on ? w.after : w.before}</dd>
        </div>
      </dl>
      <button type="button" className="hold needs-hand" onClick={() => setOn(!on)}>
        {on ? w.back : w.hand}
      </button>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}

/** A very long calm, then one bend. The line is one dollar, the bottom is 88 cents. */
const calmAt = (t: number) => (t < 0.82 ? 1 + Math.sin(t * 70) * 0.0012 : 1 - 0.1 * ((t - 0.82) / 0.18) ** 1.6);
const stableY = (p: number) => 40 + ((1 - p) / 0.12) * 240;
const stableLine = (till: number) => Array.from({ length: Math.round(till * 200) + 1 }, (_, i) => `${i ? "L" : "M"}${(i * 4.4).toFixed(1)} ${stableY(calmAt(i / 200)).toFixed(1)}`).join("");

export function Stable({ w }: { w: CoinWords["stable"] }) {
  const [t, setT] = useState(0.1);
  const price = calmAt(t);
  const slips = price < 0.995;
  return (
    <figure className="stable" data-slips={slips}>
      <div className="size-top num">
        <p>
          {w.price} <b>${price.toFixed(2)}</b>
        </p>
        <p>
          {w.have} <b className="stable-sum">{inr(Math.round(price * 100) * 200)}</b>
        </p>
      </div>
      <svg viewBox="0 0 1000 300" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <path d={`M0 ${stableY(1)}H1000`} stroke="var(--gold)" strokeOpacity={0.5} strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
        <path d={`${stableLine(t)}V${stableY(1)}H0`} fill="var(--down)" fillOpacity={slips ? 0.25 : 0} />
        <path d={stableLine(t)} fill="none" stroke={slips ? "var(--down-text)" : "#f6f1e8"} strokeWidth={3} vectorEffect="non-scaling-stroke" />
      </svg>
      <p className="stable-says" aria-live="polite">
        {slips ? w.slip : w.calm}
      </p>
      <label className="pull">
        <span>{w.hand}</span>
        <input type="range" min={0.1} max={1} step={0.005} value={t} aria-valuetext={`$${price.toFixed(2)}`} onChange={(e) => setT(+e.target.value)} className="slider slider-big w-full" />
      </label>
      <p className="open-tag">{w.tag}</p>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}

const FALLS = [5, 8.7, 9.2];

/** One bad Bitcoin day, and how far the others hang below it. */
export function Drop({ w }: { w: CoinWords["drop"] }) {
  const [down, setDown] = useState(false);
  return (
    <figure className="drop" data-down={down}>
      <div className="drop-lines num" role="img" aria-label={w.alt}>
        {w.rows.map(([name, fall], i) => (
          <div key={name} style={{ "--fall": `${FALLS[i] * 1.75}rem` } as CSSProperties}>
            <i />
            <p>
              <b>{name}</b>
              <span>−{fall}</span>
            </p>
          </div>
        ))}
      </div>
      <button type="button" className="hold needs-hand" onClick={() => setDown(!down)}>
        {down ? w.back : w.hand}
      </button>
      <figcaption>
        <strong>{w.end}</strong>
      </figcaption>
    </figure>
  );
}

/** The chat again. Now you have something to say. */
export function Reply({ w, who }: { w: CoinWords["reply"]; who: string }) {
  const [sent, setSent] = useState(0);
  const over = sent === w.you.length;
  return (
    <section className="scene reply" data-over={over}>
      <div className="shell">
        <p className="reply-again">{w.again}</p>
        <div className="reply-chat" role="group" aria-label={w.alt}>
          <p className="chat-who">{who}</p>
          <p className="bubble">{w.says}</p>
          <div aria-live="polite">
            {w.you.map((y, i) => (
              <p key={y} className="bubble bubble-you" data-sent={i < sent}>
                {y}
              </p>
            ))}
          </div>
          <p className="reply-typing">
            {who} {w.typing}
          </p>
        </div>
        {over ? (
          <p className="reply-end" ref={takeFocus} tabIndex={-1}>
            {w.end}
          </p>
        ) : (
          <button type="button" className="hold needs-hand" onClick={() => setSent(sent + 1)}>
            {sent ? w.more : w.hand}
          </button>
        )}
      </div>
    </section>
  );
}
