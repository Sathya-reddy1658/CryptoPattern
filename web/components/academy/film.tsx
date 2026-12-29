"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Glyph } from "@/lib/ui/glyph";
import { useMotionAllowed } from "@/lib/ui/motion";
import type { Scene } from "@/lib/ui/scene-types";
import type { Sky } from "@/lib/ui/sky";
import { Drawing } from "./drawing";
import type { Opening, Pin } from "./glow/opening";
import { use3d } from "./glow/use-3d";

const INK = { up: "var(--up)", down: "var(--down-text)", gold: "var(--gold)", room: "var(--room-2)", plain: "#fff", dim: "var(--muted)" };

/** The opening of a lesson. It starts by itself, then the scroll plays it on, or back. The words are simply there from the start. */
export function Film({ scene, sky, art, tag, className = "", children }: { className?: string; scene: Scene | null; sky: Sky; art: Glyph; tag?: string; children: ReactNode }) {
  const able = use3d();
  const moving = useMotionAllowed();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spots = useRef<HTMLDivElement>(null);
  const [pins, setPins] = useState<Pin[]>([]);
  const [ready, setReady] = useState(false);
  const light = able?.light ?? null;

  useEffect(() => {
    const [host, box, el] = [root.current, stage.current, canvas.current];
    if (light === null || !scene || !host || !box || !el) return;
    let stop = () => {};
    let gone = false;
    void Promise.all([import("./glow/run"), import("./glow/opening")]).then(([{ run }, { Opening }]) => {
      if (gone) return;
      const world: Opening = new Opening(scene, sky, light, box.clientWidth <= 600);
      setPins(world.pins.map(({ text, strong, tone }) => ({ text, strong, tone })));
      const from = performance.now();
      let shown = false;
      stop = run(
        el,
        box,
        (glow, f) => {
          const r = host.getBoundingClientRect();
          const scroll = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - box.clientHeight)));
          const own = Math.min(1, (performance.now() - from) / 2600);
          const start = 0.62 * (1 - (1 - own) ** 2);
          const wide = f.width >= 1024;
          world.paint(glow, f, moving ? start + (1 - start) * Math.min(1, scroll * 1.15) : 1, [...(spots.current?.children ?? [])] as HTMLElement[], wide ? { side: 0.46, lift: -0.04, room: 0.8 } : { side: 0, lift: f.width > 600 ? -0.2 : -0.1, room: f.width > 600 ? 0.5 : 0.36 });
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
  }, [scene, sky, light, moving]);

  return (
    <header ref={root} className={`film ${className}`}>
      <div ref={stage} className="film-stage" data-ready={ready}>
        <Drawing g={art} className="film-still" />
        {scene && able && <canvas ref={canvas} key={String(moving)} aria-hidden className="film-canvas" />}
        <div ref={spots} aria-hidden className="film-pins">
          {pins.map((p, i) => (
            <span key={i} style={{ color: INK[p.tone] }}>
              {p.strong && <b>{p.strong}</b>}
              {p.text}
            </span>
          ))}
        </div>
        <div className="film-words shell">{children}</div>
        {tag && <span className="film-tag tag tag-example">{tag}</span>}
      </div>
    </header>
  );
}
