"use client";

import { useEffect, useRef, useState } from "react";
import type { ArtProps } from "./art";
import { INK, TEXT } from "./solid";

const paint = (ink: string) => ({ "var(--up)": "#19f58c", "var(--down)": "#ff4a68", "var(--gold)": "#ffc53d" })[ink] ?? ink;

/** Every case is one square, so the share can be seen, not only read. */
export default function Count({ d, beat, alt }: ArtProps<"count">) {
  const [set, setSet] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const chosen = d.sets[set];
  const live = beat >= 0;
  useEffect(() => {
    const c = canvas.current;
    const pen = c?.getContext("2d");
    if (!c || !pen) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = performance.now();
    let frame = 0;
    const room = getComputedStyle(c).getPropertyValue("--room").trim() || "#8f63ff";
    const list = chosen.parts.flatMap((p) => Array<string>(p.n).fill(paint(p.ink === "room" ? room : INK[p.ink])));
    const draw = (now: number) => {
      const [w, h] = [c.clientWidth, c.clientHeight];
      const dpr = Math.min(2, devicePixelRatio);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) [c.width, c.height] = [Math.round(w * dpr), Math.round(h * dpr)];
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      pen.clearRect(0, 0, w, h);
      const rows = Math.max(1, Math.round(Math.sqrt((d.total * h) / w)));
      const cols = Math.ceil(d.total / rows);
      const [sw, sh] = [w / cols, h / rows];
      const gap = Math.min(3, sw * 0.2);
      const t = still || !live ? (live || still ? 9 : 0) : (now - from) / 1100;
      for (let i = 0; i < d.total; i++) {
        const col = Math.floor(i / rows);
        const turn = Math.min(1, Math.max(0, t * 1.5 - (col / cols) * 1.1 - ((i % rows) / rows) * 0.2));
        pen.fillStyle = turn > 0.5 ? (list[i] ?? "#3b3d49") : "#3b3d49";
        const s = turn > 0 && turn < 1 ? Math.abs(1 - turn * 2) : 1;
        pen.fillRect(col * sw + ((1 - s) * sw) / 2, (i % rows) * sh, (sw - gap) * s, sh - gap);
      }
      if (t < 2) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [chosen, d.total, live]);
  return (
    <div className="k-count">
      {d.sets.length > 1 && (
        <div role="group" className="k-tabs">
          {d.sets.map((s, i) => (
            <button key={s.name} type="button" aria-pressed={i === set} onClick={() => setSet(i)}>
              {s.name}
            </button>
          ))}
        </div>
      )}
      <p className="num k-count-all">
        <b>{d.total.toLocaleString("en-IN")}</b> {d.unit}
      </p>
      <div className="relative">
        <canvas ref={canvas} role="img" aria-label={alt} />
        {d.chance && <span aria-hidden className="k-chance" style={{ left: `${d.chance.at * 100}%` }} />}
      </div>
      {d.chance && (
        <p className="k-chance-word num">
          <i aria-hidden /> {d.chance.word}
        </p>
      )}
      <ul className="num" aria-live="polite">
        {chosen.parts.map((p) => (
          <li key={p.word} style={{ color: TEXT[p.ink] }}>
            <b key={p.n}>{p.n.toLocaleString("en-IN")}</b>
            <span>{p.word}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
