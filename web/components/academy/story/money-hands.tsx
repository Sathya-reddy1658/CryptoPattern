"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { MoneyWords } from "@/lib/ui/stories/money";
import { End, inr, Pull, signed, Sums } from "./hands";
import { takeFocus, useHold } from "./use-hold";

/** The opening: one button, two people, three bad months. */
export function Two({ w, name }: { w: MoneyWords["two"]; name: string }) {
  const [done, setDone] = useState(false);
  const [p, setP] = useState(0);
  const { hold } = useHold({ ms: 3000, onFrame: (x) => setP(Math.round(x * 60) / 60), onDone: () => setDone(true) });
  const has = done ? 35_000 : 50_000 - p * 15_000;
  const owes = [0, done ? 54_500 : 50_000 + p * 4_500];
  return (
    <section className="open two" id="top" data-stage={done ? "asked" : "wait"}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now">
          <b>{w.set}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{w.end}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="two-sides num" role="group" aria-label={w.alt}>
        {w.names.map((n, i) => (
          <div key={n}>
            <div className="two-tank" aria-hidden>
              <i style={{ transform: `scaleY(${has / 60_000})` }} />
              {i === 1 && <u style={{ transform: `translateY(${(1 - owes[1] / 60_000) * 100}%)` }} />}
            </div>
            <h3>{n}</h3>
            <p>
              {w.has} <b>{inr(has)}</b>
            </p>
            <p data-owe={i === 1 || undefined}>
              {w.owes} <b>{inr(owes[i])}</b>
            </p>
            <strong className="open-after">{w.ends[i]}</strong>
          </div>
        ))}
      </div>
      <div className="open-hand shell">
        {done ? (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        ) : (
          <button {...hold} className="hold">
            <i aria-hidden />
            <span>{p ? fill(w.month, { n: Math.min(3, 1 + Math.floor(p * 3)) }) : w.hold}</span>
          </button>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

export function Pay({ w }: { w: MoneyWords["pay"] }) {
  const [trade, setTrade] = useState(8000);
  const safe = 8000 - trade;
  const wait = safe ? fill(w.months, { n: Math.ceil(81_000 / safe) }) : w.never;
  return (
    <figure className="pay">
      <div className="pay-bar" role="img" aria-label={w.alt}>
        {[27_000, safe, trade].map((n, i) => (
          <i key={i} style={{ flexGrow: n }} />
        ))}
      </div>
      <ul className="pay-parts num">
        {w.parts.map((x, i) => (
          <li key={x}>
            {x} <b>{inr([27_000, safe, trade][i])}</b>
          </li>
        ))}
      </ul>
      <Pull name={w.hand} show={inr(trade)} say={`${inr(trade)}. ${w.safe}: ${wait}`} max={8000} step={500} value={trade} on={setTrade} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.safe, sum: wait, ink: safe ? "gold" : "down" }]} />
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** 100 parts of ₹120. A lost trade takes two of them. */
export function Pot({ w }: { w: MoneyWords["pot"] }) {
  const [lost, setLost] = useState(0);
  const cells = lost * 2;
  return (
    <figure className="pot side">
      <Sums rows={[{ name: w.left, sum: inr(12_000 - lost * 240), ink: "gold" }, { name: w.lost, sum: inr(lost * 240), ink: "down" }]} />
      <svg viewBox="0 0 396 196" role="img" aria-label={w.alt}>
        {Array.from({ length: 100 }, (_, i) => (
          <rect key={i} x={Math.floor(i / 10) * 40 + (i % 2) * 20} y={Math.floor((i % 10) / 2) * 40} width={16} height={36} fill={i < cells ? "#e34c66" : "#c9a24a"} />
        ))}
        <path d="M38 -2V198" stroke="#fff" strokeWidth={2} strokeDasharray="5 4" />
      </svg>
      <p className="say" aria-live="polite">
        {lost === 5 ? w.stop : " "}
      </p>
      <button type="button" className="hold needs-hand" onClick={() => setLost(lost === 5 ? 0 : lost + 1)}>
        {lost === 5 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Loan({ w }: { w: MoneyWords["loan"] }) {
  const [pct, setPct] = useState(0);
  const has = 50_000 * (1 + pct / 100);
  const gap = has - 54_500;
  const max = 65_000;
  return (
    <figure className="loan">
      <Sums rows={[{ name: gap < 0 ? w.short : gap ? w.over : w.zero, sum: inr(gap), ink: gap < 0 ? "down" : gap ? "up" : undefined }]} />
      <div className="loan-bars num" role="img" aria-label={w.alt}>
        <p>
          <i style={{ transform: `scaleX(${has / max})` }} />
          <span>{w.has}</span> <b>{inr(has)}</b>
        </p>
        <p>
          <i style={{ transform: `scaleX(${54_500 / max})` }} />
          <span>{w.owes}</span> <b>₹54,500</b>
        </p>
      </div>
      <Pull name={w.hand} show={`${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct)}%`} say={`${pct}%. ${gap < 0 ? w.short : w.over} ${inr(gap)}`} min={-30} max={30} step={1} value={pct} on={setPct} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Fake({ w }: { w: MoneyWords["fake"] }) {
  const [sum, setSum] = useState(0);
  return (
    <figure className="fake">
      <div className="fake-app num" role="group" aria-label={w.alt}>
        <p>{w.app}</p>
        <b data-ink="up">{signed(sum)}</b>
        <p className="fake-day">
          {w.day} {signed(Math.round(sum * 0.08))}
        </p>
        <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden>
          <path d={`M0 74 C70 ${74 - sum / 4000} 90 ${70 - sum / 2200} 150 ${68 - sum / 2000} S240 ${64 - sum / 1000} 300 ${70 - sum / 800}`} />
        </svg>
        <span className="fake-take">{w.take}</span>
      </div>
      <div>
        <Pull name={w.hand} show={inr(sum)} say={inr(sum)} max={50_000} step={500} value={sum} on={setSum} />
        <p className="note">{w.tag}</p>
        <End end={w.end} why={w.why} />
      </div>
    </figure>
  );
}

export function Who({ w }: { w: MoneyWords["who"] }) {
  const [shown, setShown] = useState(false);
  return (
    <figure className="who" data-shown={shown}>
      <ul aria-label={w.alt} aria-live="polite">
        {w.from.map((f, i) => (
          <li key={f}>
            <small>{f}</small>
            <p>{w.text[i]}</p>
            <b className="open-after">✕ {w.they}</b>
          </li>
        ))}
      </ul>
      {!shown && (
        <button type="button" className="hold needs-hand" onClick={() => setShown(true)}>
          {w.hand}
        </button>
      )}
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
      <ol>
        {w.asks.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ol>
    </figure>
  );
}

/** ₹2,000 as a square, true to size against ₹20,000. */
export function Back({ w }: { w: MoneyWords["back"] }) {
  const [sum, setSum] = useState(2000);
  const { hold } = useHold({ ms: 2600, onFrame: (p) => setSum(2000 + Math.round(p ** 1.7 * 18) * 1000), onDone: () => setSum(20_000) });
  return (
    <figure className="back side">
      <Sums rows={[{ name: w.lost, sum: inr(sum), ink: "down" }]} />
      <svg viewBox="0 0 300 300" role="img" aria-label={w.alt}>
        <rect width={300} height={300} fill="#e34c66" fillOpacity={0.32} stroke="#e34c66" style={{ transform: `scale(${Math.sqrt(sum / 20_000)})`, transformOrigin: "0 300px" }} vectorEffect="non-scaling-stroke" strokeWidth={2} />
        <rect y={300 - 94.9} width={94.9} height={94.9} fill="#e34c66" />
        <text x={10} y={284} fontSize={21} fontWeight={750} fill="#160308">₹2,000</text>
      </svg>
      {sum < 20_000 && (
        <button {...hold} className="hold">
          <i aria-hidden />
          <span>{w.hold}</span>
        </button>
      )}
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
