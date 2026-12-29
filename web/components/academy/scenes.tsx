"use client";

import { useRef } from "react";
import { useProgress } from "@/components/chart/use-progress";
import { percent } from "@/lib/ui/i18n";
import type { SceneOf } from "@/lib/ui/scene-types";

/** Every test case as one square. Green worked, red failed, grey neither. The gold line is chance. */
export function CaseField({ cases, worked, failed, chance, words }: Omit<SceneOf<"dots">, "kind">) {
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [green, red] = [Math.round(cases * worked), Math.round(cases * failed)];
  useProgress(ref, (t) => {
    const c = canvas.current;
    const pen = c?.getContext("2d");
    if (!c || !pen) return;
    const w = c.clientWidth;
    const h = c.clientHeight;
    const dpr = Math.min(2, devicePixelRatio);
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, w, h);
    // Columns fill from the left, so the share of the width is the share of the cases.
    const rows = Math.max(1, Math.round(Math.sqrt((cases * h) / w)));
    const cols = Math.ceil(cases / rows);
    const [sw, sh] = [w / cols, h / rows];
    const gap = Math.min(2, sw * 0.18, sh * 0.18);
    const shown = 0.12 + t * 1.2;
    for (let i = 0; i < cases; i++) {
      const col = Math.floor(i / rows);
      pen.globalAlpha = col / cols < shown ? 1 : 0.18;
      pen.fillStyle = i < green ? "#19f58c" : i < cases - red ? "#8b8a86" : "#ff4a68";
      pen.fillRect(col * sw, (i % rows) * sh, sw - gap, sh - gap);
    }
  });
  const other = Math.max(0, 1 - worked - failed);
  return (
    <div ref={ref}>
      <p className="num mb-3 text-muted">
        <strong className="text-2xl text-fg">{cases.toLocaleString("en-IN")}</strong> {words.cases}
      </p>
      <div className="relative">
        <canvas ref={canvas} aria-hidden className="block h-40 w-full md:h-52" />
        <span aria-hidden className="absolute -inset-y-2 w-0.5 bg-gold" style={{ left: `${chance * 100}%` }} />
      </div>
      <p className="num relative mt-2 h-6 text-sm font-semibold text-gold">
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${Math.min(80, Math.max(20, chance * 100))}%` }}>
          {words.chance} {percent(chance, 1)}
        </span>
      </p>
      <dl className="num mt-3 grid grid-cols-3 gap-4">
        {[
          [words.worked, worked, "text-up"],
          [words.unclear, other, "text-muted"],
          [words.failed, failed, "text-[var(--down-text)]"],
        ].map(([label, v, tone]) => (
          <div key={label as string} className="last:text-right [&:nth-child(2)]:text-center">
            <dt className="text-base">{label}</dt>
            <dd className={`display text-3xl ${tone}`}>{percent(v as number, 1)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
