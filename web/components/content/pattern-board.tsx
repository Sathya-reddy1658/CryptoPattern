"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { FlatCandle, PowderChart } from "@/components/chart/powder-chart";
import type { Locale } from "@/lib/contracts";
import { bodyBox, isUp, layoutChart, VIEW_W } from "@/lib/ui/chart";
import type { PatternShape } from "@/lib/ui/pattern-shapes";
import { fitCanvas, powderPuff, powderRect, type Ctx } from "@/lib/ui/powder";

const copy = {
  en: {
    worked: "When it works",
    failed: "When it fails",
    draw: "Draw it yourself",
    note: "A drawing for learning, not a real chart.",
    fill: "Fill it for me",
    clear: "Clear",
    trace: "Rub inside the outlines with your finger to fill them with powder.",
    done: "Done. Now you will spot this shape faster.",
    view: "Choose a view",
    label: (n: string, v: string) => `Drawing of the ${n} pattern. ${v}.`,
  },
  hinglish: {
    worked: "Jab chalta hai",
    failed: "Jab fail hota hai",
    draw: "Khud banao",
    note: "Yeh sikhane ki drawing hai, asli chart nahi.",
    fill: "Mere liye bhar do",
    clear: "Saaf karo",
    trace: "Outline ke andar ungli ghumao aur powder bharo.",
    done: "Ban gaya. Ab yeh shape jaldi pehchaanoge.",
    view: "Kya dekhna hai",
    label: (n: string, v: string) => `${n} pattern ki drawing. ${v}.`,
  },
};

type View = "worked" | "failed" | "draw";

export function PatternBoard({ locale, name, shape }: { locale: Locale; name: string; shape: PatternShape }) {
  const t = copy[locale];
  const [view, setView] = useState<View>("worked");
  const [sets] = useState(() => ({
    worked: [...shape.lead, ...shape.core, ...shape.worked],
    failed: [...shape.lead, ...shape.core, ...shape.failed],
  }));
  // One scale for both endings, so they can be compared.
  const [bounds] = useState(() => {
    const all = [...sets.worked, ...sets.failed];
    return [Math.min(...all.map((c) => c.low)), Math.max(...all.map((c) => c.high))];
  });

  return (
    <div>
      {view === "draw" ? (
        <TraceBoard shape={shape} t={t} />
      ) : (
        <>
          <PowderChart key={view} candles={sets[view]} label={t.label(name, t[view])} height={250} include={bounds}>
            {(l) => {
              const from = l.x(shape.lead.length) - l.slot / 2;
              const w = shape.core.length * l.slot;
              const top = l.y(Math.max(...shape.core.map((c) => c.high))) - 12;
              const bottom = l.y(Math.min(...shape.core.map((c) => c.low))) + 12;
              return <rect x={from - 3} y={Math.max(3, top)} width={w + 6} height={Math.min(l.height - 6, bottom) - Math.max(3, top)} rx="6" fill="none" stroke="var(--p-accent)" strokeWidth="3" strokeDasharray="0.1 7" strokeLinecap="round" />;
            }}
          </PowderChart>
          <p className="mt-2 min-h-12 text-base text-muted sm:min-h-0">{t.note}</p>
        </>
      )}
      <div role="group" aria-label={t.view} className="mt-3 grid gap-2 sm:grid-cols-3">
        {(["worked", "failed", "draw"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`btn ${view === v ? "btn-solid" : "btn-line"}`}>
            {t[v]}
          </button>
        ))}
      </div>
    </div>
  );
}

const HEIGHT = 250;
const CELLS = 6;

/** Colouring-in board. Taking over touch is fine here: the visitor opened it to draw. */
function TraceBoard({ shape, t }: { shape: PatternShape; t: (typeof copy)["en"] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [l] = useState(() => {
    const base = layoutChart(shape.core, { height: HEIGHT });
    const slot = Math.min(110, VIEW_W / shape.core.length);
    const shift = (VIEW_W - slot * shape.core.length) / 2;
    return { ...base, slot, body: slot * 0.64, x: (i: number) => shift + (i + 0.5) * slot };
  });
  const filled = useRef(new Set<string>());
  const pen = useRef<{ ctx: Ctx; box: DOMRect; up: string; down: string } | null>(null);
  const [done, setDone] = useState(false);

  const setup = () => {
    const el = canvas.current;
    const fit = el && fitCanvas(el);
    if (!el || !fit) return null;
    fit.ctx.scale(fit.w / VIEW_W, fit.w / VIEW_W);
    // Powder stays on the candles, with a little spill at the edge.
    fit.ctx.beginPath();
    shape.core.forEach((c, i) => {
      const { top, height } = bodyBox(c, l);
      fit.ctx.rect(l.x(i) - l.body / 2 - 5, top - 5, l.body + 10, height + 10);
    });
    fit.ctx.clip();
    const css = getComputedStyle(el);
    pen.current = { ctx: fit.ctx, box: el.getBoundingClientRect(), up: css.getPropertyValue("--p-up").trim(), down: css.getPropertyValue("--p-down").trim() };
    return pen.current;
  };
  useEffect(() => {
    setup();
    // Only once: a second setup would wipe the visitor's drawing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clear = () => {
    filled.current.clear();
    setDone(false);
    setup();
  };
  const fillAll = () => {
    const p = setup();
    if (!p) return;
    shape.core.forEach((c, i) => {
      const { top, height } = bodyBox(c, l);
      powderRect(p.ctx, l.x(i) - l.body / 2, top, l.body, height, isUp(c) ? p.up : p.down, Math.random);
    });
    setDone(true);
  };
  const rub = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = pen.current;
    if (!p || (e.pointerType === "mouse" && !e.buttons)) return;
    const k = VIEW_W / p.box.width;
    const x = (e.clientX - p.box.left) * k;
    const y = (e.clientY - p.box.top) * k;
    let near = 0;
    shape.core.forEach((_, i) => {
      if (Math.abs(l.x(i) - x) < Math.abs(l.x(near) - x)) near = i;
    });
    powderPuff(p.ctx, x, y, 17, isUp(shape.core[near]) ? p.up : p.down, Math.random, 1.6);
    let total = 0;
    shape.core.forEach((c, i) => {
      const { top, height } = bodyBox(c, l);
      const n = Math.max(1, Math.min(CELLS, Math.round(height / 14)));
      total += n;
      for (let j = 0; j < n; j++) {
        const cy = top + ((j + 0.5) * height) / n;
        if (Math.abs(x - l.x(i)) < l.body / 2 + 6 && Math.abs(y - cy) < 16) filled.current.add(`${i}:${j}`);
      }
    });
    if (filled.current.size >= total) setDone(true);
  };

  return (
    <div>
      <div className="relative" style={{ aspectRatio: `${VIEW_W} / ${HEIGHT}` }}>
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="absolute inset-0 size-full cursor-crosshair touch-none"
          onPointerDown={(e) => {
            if (pen.current && canvas.current) pen.current.box = canvas.current.getBoundingClientRect();
            rub(e);
          }}
          onPointerMove={rub}
        />
        <svg viewBox={`0 0 ${VIEW_W} ${HEIGHT}`} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full [&_rect]:fill-none [&_rect]:[stroke-dasharray:0.1_5] [&_rect]:[stroke-linecap:round] [&_rect]:[stroke-width:3]">
          {shape.core.map((c, i) => (
            <FlatCandle key={i} c={c} x={l.x(i)} l={l} />
          ))}
        </svg>
      </div>
      <div className="mt-2 flex min-h-12 flex-wrap items-center justify-between gap-x-4">
        <p className="text-base" role="status">
          {done ? <strong>{t.done}</strong> : t.trace}
        </p>
        <button type="button" className="link min-h-11 text-base" onClick={done ? clear : fillAll}>
          {done ? t.clear : t.fill}
        </button>
      </div>
    </div>
  );
}
