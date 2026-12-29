"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useScene } from "@/components/scenes/use-scene";
import type { Fall } from "./calculators";
import type { WallScene } from "./wall-scene";

const load = () => import("./wall-scene").then((m) => m.default);

/** Candles on both sides of the road, near ones larger: x, top, width, height. */
const ROAD = [
  [20, 90, 92, 330],
  [148, 190, 60, 190],
  [236, 170, 40, 150],
  [300, 232, 28, 84],
  [352, 224, 18, 70],
  [632, 238, 18, 56],
  [676, 200, 28, 112],
  [730, 226, 40, 108],
  [800, 120, 62, 236],
  [896, 170, 90, 250],
];

/** You at your entry, the forced exit ahead of you. `gap` is how far away it is: 0.1 is 10 percent. */
export function Wall({ gap, falls, sign, children }: { gap: number | null; falls: Fall[]; sign: (f: Fall) => string; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const signs = useRef<HTMLDivElement>(null);
  const { scene, ready, moving, redraw } = useScene<WallScene>(canvas, load);

  useEffect(() => {
    const s = scene.current;
    if (!s || !ready) return;
    const spots = signs.current?.children;
    if (spots)
      s.setMarks(
        falls.map((f) => f.move),
        (i, x, y, seen) => {
          const el = spots[i] as HTMLElement | undefined;
          if (!el) return;
          // On a phone the slider sits over the near end of the road.
          const covered = window.innerWidth < 900 && y > (spots[i].closest(".brink")?.querySelector<HTMLElement>(".brink-hold")?.offsetTop ?? 1e9) - 14;
          el.style.opacity = covered ? "0" : String(seen);
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
        },
      );
  }, [ready, scene, falls]);
  useEffect(() => {
    scene.current?.go(gap);
    redraw();
  });
  useEffect(() => {
    if (!moving) return;
    const aim = (e: PointerEvent) => {
      if (e.pointerType === "mouse") scene.current?.look((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", aim, { passive: true });
    return () => window.removeEventListener("pointermove", aim);
  }, [moving, scene]);

  return (
    <div className="brink">
      {/* The same road, drawn flat: first paint, and where 3D cannot run. */}
      <div aria-hidden className="brink-still" style={{ "--near": gap === null ? 0 : 1 / (1 + gap * 22) } as CSSProperties}>
        <i />
        <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice">
          {ROAD.map(([x, top, w, h]) => (
            <g key={x}>
              <rect x={x + w * 0.48} y={top - h * 0.14} width={w * 0.04} height={h * 1.28} />
              <rect x={x + w * 0.25} y={top} width={w * 0.5} height={h} />
            </g>
          ))}
        </svg>
      </div>
      <canvas ref={canvas} aria-hidden className={`brink-canvas ${ready ? "opacity-100" : "opacity-0"}`} />
      <div aria-hidden className="brink-shade" />
      <div ref={signs} aria-hidden className={`brink-signs num ${ready ? "" : "hidden"}`}>
        {falls.map((f) => (
          <span key={f.move} style={{ opacity: 0 }}>
            {sign(f)}
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
