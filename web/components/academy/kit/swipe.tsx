"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { ArtProps } from "./art";
import Chart from "./chart";

/** The same place, twice. Pull the line to see one or the other. */
export default function Swipe({ d, beat, alt }: ArtProps<"swipe">) {
  const [at, setAt] = useState(50);
  const [held, setHeld] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pull = (e: PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    setAt(Math.min(100, Math.max(0, ((e.clientX - b.left) / b.width) * 100)));
  };
  const chart = (side: { chart: typeof d.left.chart }) => <Chart d={{ kit: "chart", chart: side.chart, upto: [side.chart.candles.length] }} beat={beat} alt={alt} />;
  return (
    <div
      ref={box}
      className="k-swipe"
      data-held={held}
      style={{ "--at": `${at}%` } as CSSProperties}
      onPointerDown={(e) => {
        setHeld(true);
        pull(e);
      }}
      onPointerMove={(e) => held && pull(e)}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
    >
      <div className="k-swipe-side" data-side="right">{chart(d.right)}</div>
      <div className="k-swipe-side" data-side="left" aria-hidden>{chart(d.left)}</div>
      <b className="k-swipe-name" data-side="left">{d.left.name}</b>
      <b className="k-swipe-name" data-side="right">{d.right.name}</b>
      <span className="k-swipe-line" aria-hidden>
        <i>↔</i>
      </span>
      <input type="range" min={0} max={100} value={Math.round(at)} aria-label={d.drag} onChange={(e) => setAt(+e.target.value)} />
    </div>
  );
}
