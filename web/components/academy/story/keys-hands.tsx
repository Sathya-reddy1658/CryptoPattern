"use client";

import { useEffect, useRef, useState } from "react";
import { fill } from "@/lib/ui/fill";
import { motionAllowed } from "@/lib/ui/motion";
import type { KeyWords } from "@/lib/ui/stories/keys";
import { End, inr, Pull, Sums } from "./hands";
import { takeFocus, useHold } from "./use-hold";

/** The opening: you want your money out, and the days run. */
export function Case({ w, name }: { w: KeyWords["case"]; name: string }) {
  const [stage, setStage] = useState<"wait" | "run" | "asked">("wait");
  const day = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (stage !== "run") return;
    const still = !motionAllowed();
    let frame = 0;
    let start = 0;
    const tick = (t: number) => {
      start ||= t;
      const p = still ? 1 : Math.min(1, (t - start) / 4200);
      // Slow at first: every one of the first days is felt.
      day.current!.textContent = fill(w.day, { n: 1 + Math.round(p ** 2.6 * 365) });
      if (p < 1) frame = requestAnimationFrame(tick);
      else setStage("asked");
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stage, w.day]);
  return (
    <section className="open case" id="top" data-stage={stage}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now">
          <b>{w.want}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{w.still}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="case-app num" role="group" aria-label={w.alt}>
        <p>{w.app}</p>
        <p>
          {w.balance} <b>₹8,000</b>
        </p>
        <button type="button" disabled={stage !== "wait"} onClick={() => setStage("run")} className="case-take needs-hand">
          {stage === "wait" ? w.take : w.paused}
        </button>
        <p className="case-day" aria-hidden>
          <span ref={day}>{fill(w.day, { n: 366 })}</span>
        </p>
      </div>
      <div className="open-hand shell">
        {stage === "asked" && (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

type State = keyof KeyWords["fail"]["state"];
/** For each event: what happens on the exchange, and in the wallet. */
const HITS: [State, State][] = [["stuck", "ok"], ["ok", "gone"], ["ok", "gone"]];

export function Fail({ w }: { w: KeyWords["fail"] }) {
  const [hit, setHit] = useState<number | null>(null);
  return (
    <figure className="fail">
      <div className="fail-two" role="group" aria-label={w.alt} aria-live="polite">
        {w.places.map((place, i) => {
          const state = hit === null ? null : HITS[hit][i];
          return (
            <div key={place} data-state={state ?? "calm"}>
              <svg viewBox="0 0 140 100" aria-hidden>
                {i === 0 ? (
                  <path d="M20 14H120V86H20ZM30 24H110V76H30ZM70 50m-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0M70 35V29M70 65V71M55 50H49M85 50H91M34 86V94M106 86V94" />
                ) : (
                  <path d="M44 50m-22 0a22 22 0 1 0 44 0a22 22 0 1 0 -44 0M44 50m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M66 50H124V68M108 50V62" />
                )}
              </svg>
              <h3>{place}</h3>
              <p>{w.own[i]}</p>
              <b>{state ? w.state[state] : w.good[i]}</b>
            </div>
          );
        })}
      </div>
      <p className="fail-which">{w.which}</p>
      <div className="picks picks-words" role="group" aria-label={w.which}>
        {w.events.map((e, i) => (
          <button key={e} type="button" aria-pressed={hit === i} onClick={() => setHit(i)}>
            {e}
          </button>
        ))}
      </div>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Split({ w }: { w: KeyWords["split"] }) {
  const [app, setApp] = useState(50_000);
  return (
    <figure className="parted">
      <Sums rows={[{ name: w.app, sum: inr(app), ink: "down" }, { name: w.wallet, sum: inr(50_000 - app), ink: "gold" }]} />
      <div className="parted-bar" role="img" aria-label={w.alt}>
        <i style={{ transform: `scaleX(${app / 50_000})` }} />
      </div>
      <Pull name={w.hand} show={inr(app)} say={`${w.app} ${inr(app)}. ${w.wallet} ${inr(50_000 - app)}`} max={50_000} step={1000} value={app} on={setApp} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** Twelve words, shown one by one while the button is held. The money goes with them. */
export function Seed({ w }: { w: KeyWords["seed"] }) {
  const [shown, setShown] = useState(0);
  const box = useRef<HTMLElement>(null);
  const { hold } = useHold({
    ms: 3200,
    onFrame: (p) => {
      box.current?.style.setProperty("--p", String(p));
      setShown(Math.min(12, Math.floor(p * 12.01)));
    },
    onDone: () => navigator.vibrate?.(60),
  });
  return (
    <figure ref={box} className="seed">
      <Sums rows={[{ name: w.left, sum: shown === 12 ? "₹0" : "₹35,000", ink: shown === 12 ? "down" : "gold" }]} />
      <ol role="group" aria-label={w.alt}>
        {w.words.map((x, i) => (
          <li key={x} data-shown={i < shown} aria-hidden={i >= shown}>
            {x}
          </li>
        ))}
      </ol>
      {shown === 12 ? (
        <p className="say seed-gone" aria-live="polite">
          {w.gone}
        </p>
      ) : (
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

export function Locks({ w }: { w: KeyWords["locks"] }) {
  const [shut, setShut] = useState(0);
  return (
    <figure className="locks">
      <ol aria-label={w.alt} aria-live="polite">
        {w.rows.map(([name, why], i) => (
          <li key={name} data-shut={i < shut}>
            <svg viewBox="0 0 60 64" aria-hidden>
              <path d="M16 30V20a14 14 0 0 1 28 0V30" className="lock-bow" />
              <path d="M8 30H52V60H8ZM30 41V50" />
            </svg>
            <p>
              <b>{name}</b>
              <span>{why}</span>
            </p>
          </li>
        ))}
      </ol>
      {shut < 4 && (
        <button type="button" className="hold needs-hand" onClick={() => setShut(shut + 1)}>
          {w.hand}
        </button>
      )}
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const TRACKS = { A: "M30 110C120 110 130 40 220 40H400", B: "M30 110C120 110 130 180 220 180H560" };
const ENDS = { A: "translate(400px, 40px)", B: "translate(560px, 180px)" };

/** Two tracks, one station. */
export function Send({ w }: { w: KeyWords["send"] }) {
  const [track, setTrack] = useState<"A" | "B">("A");
  const [gone, setGone] = useState(false);
  return (
    <figure className="send" data-gone={gone ? track : "no"}>
      <div className="send-names">
        <p>{w.from}</p>
        <p>
          {w.to}
          <b>{w.track} B</b>
        </p>
      </div>
      <svg viewBox="0 0 600 220" role="img" aria-label={w.alt}>
        <defs>
          <linearGradient id="fog" gradientUnits="userSpaceOnUse" x1={220} x2={410}>
            <stop stopColor="#fff" stopOpacity={0.6} />
            <stop offset={1} stopColor="#fff" stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={TRACKS.A} stroke={track === "A" ? "url(#fog)" : "#fff"} strokeOpacity={track === "A" ? 1 : 0.14} fill="none" strokeWidth={3} strokeDasharray="10 7" />
        <path d={TRACKS.B} stroke="#fff" strokeOpacity={track === "B" ? 0.7 : 0.14} fill="none" strokeWidth={3} strokeDasharray="10 7" />
        <rect x={562} y={160} width={30} height={40} fill="none" stroke="var(--gold)" strokeWidth={3} />
        <text x={236} y={28} fontSize={24} fontWeight={700} fill="#ece7dc">A</text>
        <text x={236} y={168} fontSize={24} fontWeight={700} fill="#ece7dc">B</text>
        <circle r={12} fill="var(--gold)" className="send-coin" style={{ transform: gone ? ENDS[track] : "translate(30px, 110px)" }} />
      </svg>
      <p className="say" aria-live="polite">
        {gone ? (track === "A" ? w.lost : w.came) : " "}
      </p>
      <div className="picks num" role="group" aria-label={w.track}>
        {(["A", "B"] as const).map((x) => (
          <button key={x} type="button" aria-pressed={track === x} onClick={() => { setTrack(x); setGone(false); }}>
            {w.track} {x}
          </button>
        ))}
      </div>
      <button type="button" className="hold needs-hand" onClick={() => setGone(!gone)}>
        {gone ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Fee({ w }: { w: KeyWords["fee"] }) {
  const [sum, setSum] = useState(500);
  const share = +((150 / sum) * 100).toFixed(sum > 3000 ? 1 : 0);
  return (
    <figure className="fee">
      <p className="fee-set">{w.set}</p>
      <Sums rows={[{ name: w.hand, sum: inr(sum) }, { name: w.share, sum: `${share}%`, note: w.of, ink: "down" }]} />
      <div className="parted-bar" role="img" aria-label={w.alt}>
        <i style={{ transform: `scaleX(${150 / sum})` }} />
      </div>
      <Pull name={w.hand} show={inr(sum)} say={`${inr(sum)}. ${w.share} ${share}% ${w.of}`} min={500} max={15_000} step={100} value={sum} on={setSum} />
      <End end={w.end} />
    </figure>
  );
}
