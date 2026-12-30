"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { SheetWords } from "@/lib/ui/stories/sheet";
import { walkThrough } from "@/lib/ui/walk";
import { Dot, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, inr, Pull, Sums } from "./hands";

const NIGHT = walkThrough([100, 101, 99, 99.6, 96, 97, 93, 93.8, 89], 4, 14);
export function Towards11({ w, name }: { w: SheetWords["open"]; name: string }) {
  const [h, setH] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <Cold
      look="towards"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <p className="thought" aria-live="polite">
            {w.think[h]}
          </p>
          <Plot of={NIGHT} n={8 + h * 6} alt={w.alt} />
        </>
      }
    >
      <Pull
        name={w.hand}
        show={w.hours[h]}
        say={`${w.hours[h]}. ${w.think[h]}`}
        min={0}
        max={4}
        step={1}
        value={h}
        on={(v) => {
          setH(v);
          if (v === 4) setDone(true);
        }}
      />
    </Cold>
  );
}

export function EightQuestions({ w, names }: { w: SheetWords["blank"]; names: string[] }) {
  const [k, setK] = useState<number>();
  return (
    <figure className="eightasks">
      <p className="road-say" aria-live="polite">
        {k === undefined ? w.none : w.says[k]}
      </p>
      <div className="asks" role="group" aria-label={w.set}>
        {names.map((n, i) => (
          <button key={n} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            <b>{i + 1}</b> {n} <i aria-hidden />
          </button>
        ))}
      </div>
      <End end={w.end} />
    </figure>
  );
}

export function EightLines({ w }: { w: SheetWords["lines"] }) {
  const [n, setN] = useState(0);
  return (
    <figure className="eightlines">
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 8 ? 0 : n + 1)}>
        {n === 8 ? w.again : fill(w.hand, { n: n + 1 })}
      </button>
      <ol className="plan-page">
        {w.of.map(([name, text], i) => (
          <li key={name} data-on={i < n}>
            <span>{name}</span>
            <b>{text}</b>
          </li>
        ))}
      </ol>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const TRY = walkThrough([82, 86, 83, 87.5, 84.5, 88.6, 85, 89, 86.4, 91.2, 90.6, 94], 3, 10);
const STRONG = [2, 8, 14, 20, 26];
const CLOSE = TRY.findIndex((c) => c.close > 90);
export function SendToFriend({ w }: { w: SheetWords["friend"] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="sendit side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={w.big[k]} ink={k ? "gold" : "down"}>
        {w.says[k]}
      </Verdict>
      <Plot
        of={TRY}
        alt={w.alt}
        back={({ x }) => (k ? [CLOSE] : STRONG).map((i) => <rect key={i} x={x(i) - 9} width={18} height={320} fill={k ? "var(--gold)" : "var(--down)"} fillOpacity={0.24} />)}
        front={({ x, y }) => k === 1 && (
          <>
            <Rule d={`M0 ${y(90)}H620`} />
            <Dot x={x(CLOSE)} y={y(TRY[CLOSE].close)} />
          </>
        )}
      />
      <p className="note">{w.tag}</p>
      <End end={w.end} />
    </figure>
  );
}

const DRIFT = walkThrough([100, 101.2, 99.6, 100.8, 99.2, 100.9, 99.8, 101, 99.5, 100.6, 100], 3, 27).slice(0, 30);
export function NothingHappened({ w }: { w: SheetWords["five"] }) {
  const [n, setN] = useState(1);
  const out = n === 30;
  const y = scaleY(95.5, 104.5, 320);
  return (
    <figure className="nothing side">
      <Verdict big={out ? w.out : w.wait} ink={out ? "gold" : undefined}>
        {out ? w.outSay : w.waitSay}
      </Verdict>
      <div className="lined">
        <Plot
          of={DRIFT}
          n={n}
          y={y}
          alt={w.alt}
          front={(at) => (
            <>
              <Rule d={`M0 ${at.y(104)}H620`} ink="var(--up)" dashed />
              <Rule d={`M0 ${at.y(96)}H620`} ink="var(--down)" dashed />
              {out && <Rule d={`M${at.x(29) + 8} 0V320`} />}
            </>
          )}
        />
        {[104, 96].map((p, i) => (
          <span key={p} data-ink={i ? "down" : "up"} className={i ? "above" : ""} style={{ top: `${(y(p) / 320) * 100}%`, left: 0 }}>
            {w.names[i]}
          </span>
        ))}
      </div>
      <Pull name={w.hand} show={`${n} / 30`} say={`${n}. ${out ? w.out : w.wait}`} min={1} max={30} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function SkipIt({ w }: { w: SheetWords["eight"] }) {
  const [n, setN] = useState(1);
  return (
    <figure className="skipit side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.saved, sum: `+${inr(n * 60)}`, ink: "gold" }, { name: w.plus, sum: "?" }]} />
      </div>
      <svg viewBox="0 0 400 120" role="img" aria-label={w.alt}>
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i}>
            <rect x={i * 40 + 5} y={20} width={30} height={80} fill={i < n ? "none" : "#2c3145"} stroke={i < n ? "var(--gold)" : "#5b6076"} strokeWidth={2} strokeDasharray={i < n ? "5 5" : undefined} />
            {i < n && <path d={`M${i * 40 + 5} 100l30 -80`} stroke="var(--gold)" strokeWidth={2} />}
          </g>
        ))}
      </svg>
      <Pull name={w.hand} show={String(n)} say={`${n}. ${w.saved} ${inr(n * 60)}`} min={0} max={10} step={1} value={n} on={setN} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function OneChange({ w, names }: { w: SheetWords["change"]; names: string[] }) {
  const [k, setK] = useState(0);
  const touched = k ? [1, 2, 5] : [2];
  return (
    <figure className="onechange side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={w.big[k]} ink={k ? "down" : "gold"}>
        {w.says[k]}
      </Verdict>
      <ol className="touched" aria-label={w.alt}>
        {names.map((n, i) => (
          <li key={n} data-on={touched.includes(i)}>
            {n}
            {touched.includes(i) && <b>{k ? "?" : "→"}</b>}
          </li>
        ))}
      </ol>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
