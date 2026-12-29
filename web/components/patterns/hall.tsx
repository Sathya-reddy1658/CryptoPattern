"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { use3d } from "@/components/academy/glow/use-3d";
import { percent } from "@/lib/ui/i18n";
import { useMotionAllowed } from "@/lib/ui/motion";
import { flatOf, type Solid } from "@/lib/ui/solid";
import { Shape } from "./library";

export interface Exhibit {
  name: string;
  href: string;
  solid: Solid;
  worked: number | null;
  chance: number | null;
}
interface Words {
  worked: string;
  chance: string;
  before: string;
  after: string;
}

/** The entrance: patterns as solid objects in a slow circle. Drag it, or step with the arrows. */
export function Hall({ exhibits, words: w, children }: { exhibits: Exhibit[]; words: Words; children: ReactNode }) {
  const able = use3d();
  const moving = useMotionAllowed();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef({ goal: 0, held: false, x: 0, from: 0, rest: 0 });
  const [front, setFront] = useState(0);
  const [ready, setReady] = useState(false);
  const light = able?.light ?? null;
  const n = exhibits.length;
  const now = exhibits[front];
  const still = useMemo(() => flatOf(now.solid), [now]);

  useEffect(() => {
    const [host, el] = [box.current, canvas.current];
    if (light === null || !host || !el) return;
    let stop = () => {};
    let gone = false;
    void Promise.all([import("@/components/academy/glow/run"), import("@/components/academy/glow/solids")]).then(([{ run }, { Ring }]) => {
      if (gone) return;
      const ring = new Ring(exhibits.map((e) => e.solid));
      let shown = false;
      let last = -1;
      stop = run(
        el,
        host,
        (glow, f) => {
          const t = turn.current;
          // It walks on by itself until someone takes hold of it.
          if (!f.still && !t.held && t.rest >= 0) {
            t.rest += f.delta;
            if (t.rest > 4.2) {
              t.goal = Math.round(t.goal) + 1;
              t.rest = 0;
            }
          }
          ring.goal = t.goal;
          const wide = f.width >= 1024;
          ring.paint(glow, f, wide ? { side: 0.42, lift: 0.02, far: 13 } : { side: 0, lift: -0.2, far: f.width > 600 ? 17 : 23 });
          const at = ((Math.round(t.goal) % n) + n) % n;
          if (at !== last) setFront((last = at));
          if (!shown) setReady((shown = true));
        },
        { light, still: !moving },
      );
    });
    return () => {
      gone = true;
      stop();
      setReady(false);
    };
  }, [exhibits, light, moving, n]);

  const step = (by: number) => {
    const t = turn.current;
    t.goal = Math.round(t.goal) + by;
    t.rest = -1;
    setFront(((t.goal % n) + n) % n);
    window.dispatchEvent(new Event("resize"));
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest("a, button")) return;
    turn.current = { ...turn.current, held: true, x: e.clientX, from: turn.current.goal, rest: -1 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const t = turn.current;
    if (t.held) t.goal = t.from - (e.clientX - t.x) / 260;
  };
  const up = () => {
    const t = turn.current;
    if (!t.held) return;
    t.held = false;
    t.goal = Math.round(t.goal);
    window.dispatchEvent(new Event("resize"));
  };
  return (
    <header ref={box} className="hall" data-ready={ready} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <Shape p={still} className="hall-still" />
      {able && <canvas ref={canvas} key={String(moving)} aria-hidden className="film-canvas" />}
      <div className="shell hall-words">
        <div className="hall-title">{children}</div>
        <div className="hall-front">
          <button type="button" aria-label={w.before} onClick={() => step(-1)}>
            ←
          </button>
          <Link href={now.href}>
            <span className="display block">{now.name}</span>
            {now.worked !== null && (
              <span className="num">
                {w.worked} {percent(now.worked, 1)} · {w.chance} {percent(now.chance ?? 0, 1)}
              </span>
            )}
          </Link>
          <button type="button" aria-label={w.after} onClick={() => step(1)}>
            →
          </button>
        </div>
      </div>
    </header>
  );
}
