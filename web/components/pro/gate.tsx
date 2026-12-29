"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useScene } from "@/components/scenes/use-scene";
import type { Locale } from "@/lib/contracts";
import { seeded } from "@/lib/ui/random";
import { accountStore } from "@/lib/ui/store";
import { clamp01, ramp } from "@/lib/ui/trade";
import type { GateScene } from "./gate-scene";
import { CardFace } from "./member-card";

const own = {
  en: { swipe: "Swipe the card", open: "It's open. Scroll to walk in.", skip: "Skip the walk" },
  hinglish: { swipe: "Card swipe karo", open: "Khul gaya. Scroll karo, andar aao.", skip: "Seedha neeche chalo" },
};
const load = () => import("./gate-scene").then((m) => m.default);

const rand = seeded(499);
/** The same candles as in the 3D gate, worked out once. */
const CANDLES = Array.from({ length: 27 }, (_, i) => ({ up: i % 5 !== 3 && i % 7 !== 5, h: (2.6 + rand() * 2.8) * 43 })).reduce<{ x: number; y: number; h: number; up: boolean; level: number }[]>((list, c, i) => {
  const level = (list.at(-1)?.level ?? -2.4) + (c.up ? 0.42 : -0.5);
  return [...list, { ...c, level, x: (i - 13) * 44, y: -level * 18 }];
}, []);

/** The gate as a flat drawing: what everyone sees first, and what stays where 3D cannot run. */
function StillGate() {
  return (
    <svg viewBox="-500 -300 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden className="gate-still">
      <defs>
        <linearGradient id="gate-gold" x1="0" x2="1">
          <stop offset="0" stopColor="#6b4610" />
          <stop offset=".3" stopColor="#ffdf94" />
          <stop offset=".5" stopColor="#c98f2b" />
          <stop offset="1" stopColor="#2a1a05" />
        </linearGradient>
        <radialGradient id="gate-sun">
          <stop offset="0" stopColor="#ffd98a" />
          <stop offset=".35" stopColor="#c77f1e" stopOpacity=".6" />
          <stop offset="1" stopColor="#050403" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse rx={420} ry={230} fill="url(#gate-sun)" />
      {CANDLES.map(({ x, y, h, up }) => (
        <g key={x} fill="url(#gate-gold)" opacity={up ? 1 : 0.45}>
          <rect x={x - 2.5} y={y - h / 2 - 116} width={5} height={h + 232} opacity={0.6} />
          <rect x={x - 17} y={y - h / 2} width={34} height={h} />
        </g>
      ))}
    </svg>
  );
}

/**
 * The way in. Swipe the card, or just scroll, and the candles of the gate slide apart. Then the page walks
 * through it, past a sign for everything that is inside.
 */
export function Gate({ children, signs, facts, card, locale }: { children: ReactNode; signs: string[]; facts: ReactNode; card: { name: string; member: string; alt: string; brand: string }; locale: Locale }) {
  const t = own[locale];
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const hall = useRef<HTMLUListElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const swiped = useRef(0);
  const [at, setAt] = useState(0);
  const { pro } = accountStore.use();
  const { scene, ready, moving, redraw } = useScene<GateScene>(canvas, load);
  const opened = at === 100;

  useEffect(() => {
    swiped.current = at === 100 ? 1 : (at / 100) * 0.45;
    if (!moving && scene.current) {
      scene.current.go(swiped.current, 0);
      redraw();
    }
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (!moving) {
      text.current?.removeAttribute("style");
      return;
    }
    let frame = 0;
    let shown = -1;
    const step = () => {
      frame = requestAnimationFrame(step);
      const box = el.getBoundingClientRect();
      const long = box.height - window.innerHeight;
      const p = long > 10 ? clamp01(-box.top / long) : 0;
      scene.current?.go(Math.max(swiped.current, ramp(p, 0, 0.13)), ramp(p, 0.1, 1));
      const now = shown < 0 ? p : Math.abs(p - shown) < 0.0002 ? p : shown + (p - shown) * 0.16;
      if (now === shown) return;
      shown = now;
      if (text.current) {
        const fade = 1 - ramp(now, 0.04, 0.13);
        text.current.style.opacity = fade.toFixed(3);
        text.current.style.transform = `scale(${(1 + ramp(now, 0, 0.13) * 0.12).toFixed(3)})`;
        text.current.style.visibility = fade ? "visible" : "hidden";
      }
      const steps = hall.current?.children;
      if (steps) {
        // The last sign is still in front of you when the walk ends, so no screen is ever empty.
        const walked = ramp(now, 0.1, 0.97) * steps.length;
        const phone = window.innerWidth < 900;
        for (let i = 0; i < steps.length; i++) {
          // How far ahead this sign still is. 1 is right in front of you.
          const far = (i + 1 - walked) * (phone ? 1.25 : 1.5) + 1;
          const sign = steps[i] as HTMLElement;
          const seen = now > 0.09 && far > 0.36 && far < 2.4;
          sign.style.visibility = seen ? "visible" : "hidden";
          if (!seen) continue;
          sign.style.opacity = (phone ? Math.min(ramp(far, 0.72, 0.84), 1 - ramp(far, 1.8, 2.05)) : Math.min(ramp(far, 0.38, 0.5), 1 - ramp(far, 1.6, 1.85))).toFixed(3);
          sign.style.transform = `translate(-50%, -50%) translate(${((i % 2 ? 1 : -1) * 9 * (1 / far - 0.4)).toFixed(2)}vw, ${((1 - 1 / far) * -7).toFixed(2)}svh) scale(${(1 / far).toFixed(3)})`;
        }
      }
      if (flash.current) flash.current.style.opacity = (ramp(now, 0.9, 1) * 0.3).toFixed(3);
    };
    const near = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame(step);
    });
    near.observe(el);
    const aim = (e: globalThis.PointerEvent) => {
      if (e.pointerType === "mouse") scene.current?.look((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", aim, { passive: true });
    return () => {
      near.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", aim);
    };
  }, [moving, scene]);

  // Let go past the middle and it goes through. Before that, the card comes back.
  const drop = () => setAt((v) => (v > 45 ? 100 : 0));
  return (
    <header ref={root} className="gate">
      <div className="gate-pin">
        <StillGate />
        <canvas ref={canvas} aria-hidden className={`gate-canvas ${ready ? "opacity-100" : "opacity-0"}`} />
        <div aria-hidden className="gate-shade" />
        <div ref={text} className="shell gate-text">
          <div className="min-w-0">{children}</div>
          {facts}
          <div className="gate-reader" data-open={opened}>
            <div className="gate-rail" aria-hidden>
              <span className="gate-slot" />
              <span className="gate-lamp" />
            </div>
            <div className="gate-card" style={{ "--at": at / 100 } as CSSProperties}>
              <CardFace name={pro ? card.member : card.name} brand={card.brand} />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={at}
              aria-label={`${t.swipe}. ${card.alt}`}
              onChange={(e) => setAt(Number(e.target.value))}
              onPointerUp={drop}
              onTouchEnd={drop}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                setAt(opened ? 0 : 100);
              }}
              className="gate-swipe"
            />
            <p className="gate-hint" aria-live="polite">
              {opened ? t.open : t.swipe}
              {!opened && (
                <span aria-hidden className="gate-arrows">
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </p>
          </div>
        </div>
        {/* The same list stands on the PRO plan further down, so it is only read out there. */}
        <ul ref={hall} aria-hidden className="gate-hall">
          {signs.map((s) => {
            const [first, ...rest] = s.split(": ");
            return (
              <li key={s}>
                <span className="big block text-[#ffedc2]">{first}</span>
                {rest.length > 0 && <span className="mt-3 block text-[clamp(1.15rem,1rem+0.9vw,1.8rem)] font-semibold text-gold">{rest.join(": ")}</span>}
              </li>
            );
          })}
        </ul>
        <a href="#inside" className="link gate-skip">
          {t.skip}
        </a>
        <div ref={flash} aria-hidden className="gate-flash" />
      </div>
    </header>
  );
}
