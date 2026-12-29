"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useScene } from "@/components/scenes/use-scene";
import type { FullSignal, Locale } from "@/lib/contracts";
import { signedPercent } from "@/lib/ui/signals";
import { clamp01, mix, ramp, smooth } from "@/lib/ui/trade";
import type { SeaScene } from "./sea-scene";

const own = {
  en: {
    up: ["This line is zero.", "A bar above it earned that much, after fees. Each fine line is 1% of the money in the trade."],
    down: ["Now look underneath.", "These trades lost money. Same scale as the wins, nothing shrunk."],
    end: ["Pick one. Watch it again.", "Tap a bar, or start with the latest."],
    replay: "Replay a trade",
    list: "Skip to the list",
  },
  hinglish: {
    up: ["Yeh line zero hai.", "Jo patti iske upar hai, usne fees ke baad utna kamaya. Har patli line trade ke paise ka 1% hai."],
    down: ["Ab neeche dekho.", "In trades mein paisa gaya. Scale wahi, kuch chhota nahi kiya."],
    end: ["Ek chuno. Phir se dekho.", "Kisi patti par tap karo, ya sabse naye se shuru karo."],
    replay: "Trade phir se chalao",
    list: "Seedha list par jao",
  },
};
const load = () => import("./sea-scene").then((m) => m.default);
const SPOTS = 16;

/** The same picture without 3D: bars on the zero line, with a fine line for every percent. */
function StillSea({ line }: { line: FullSignal[] }) {
  const last = line.slice(-14);
  const max = Math.max(0.0001, ...last.map((t) => Math.abs(t.resultAfterFees ?? 0)));
  return (
    <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden className="sea-still">
      <defs>
        <linearGradient id="sea-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#03060d" />
          <stop offset="1" stopColor="#0b1a30" />
        </linearGradient>
        <linearGradient id="sea-water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#081220" />
          <stop offset="1" stopColor="#03060d" />
        </linearGradient>
      </defs>
      <rect width={1000} height={400} fill="url(#sea-sky)" />
      <rect y={400} width={1000} height={200} fill="url(#sea-water)" />
      {Array.from({ length: Math.min(40, Math.floor(max * 100)) }, (_, i) => ((i + 1) / 100 / max) * 170).map((y) => (
        <path key={y} d={`M0 ${400 - y}H1000M0 ${400 + y}H1000`} stroke="#9fc0ee" strokeOpacity={0.16} />
      ))}
      <g data-many={last.length > 6 || undefined}>
        {last.map((t, i) => {
          const v = t.resultAfterFees;
          const x = (last.length > 6 ? 500 : 500 - last.length * 18) + i * 36;
          const h = v === null ? 0 : (Math.abs(v) / max) * 170;
          return v === null ? <rect key={t.id} x={x + 6} y={398} width={14} height={4} fill="#a9a79f" /> : <rect key={t.id} x={x + 6} y={v > 0 ? 400 - h : 400} width={14} height={h} fill={v > 0 ? "var(--up)" : "var(--down)"} />;
        })}
      </g>
      <path d="M0 400H1000" stroke="#b8efff" strokeWidth={2} />
    </svg>
  );
}

/**
 * The way in: every trade on one line. Wins stand over zero, losses hang under it, and scrolling takes
 * you along them and then down. Tapping a block opens that trade in the player.
 */
export function Sea({
  children,
  trades,
  chosen,
  onPick,
  cancelled,
  tag,
  locale,
}: {
  children: ReactNode;
  trades: FullSignal[] | null;
  chosen: string | null;
  onPick: (t: FullSignal) => void;
  cancelled: string;
  tag: ReactNode;
  locale: Locale;
}) {
  const t = own[locale];
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const line = useMemo(() => [...(trades ?? [])].reverse(), [trades]);
  const { scene, ready, moving, redraw } = useScene<SeaScene>(canvas, load);
  const has = line.length > 0;

  useEffect(() => {
    const s = scene.current;
    if (!s || !ready) return;
    s.setBlocks(line.map((x) => ({ id: x.id, v: x.resultAfterFees })));
    const spots = names.current?.children;
    // Where the opening words end. Names of blocks stay out of there.
    const title = words.current?.firstElementChild as HTMLElement | null | undefined;
    let bottom = 0;
    let right = 0;
    if (spots)
      s.onPlace((spot, i, x, y, below, seen) => {
        if (spot === 0) {
          const pin = canvas.current?.getBoundingClientRect();
          const shown = title && title.style.visibility !== "hidden";
          bottom = right = 0;
          for (const part of shown && pin ? title.children : []) {
            const box = part.getBoundingClientRect();
            bottom = Math.max(bottom, box.bottom - (pin?.top ?? 0));
            right = Math.max(right, box.right - (pin?.left ?? 0));
          }
        }
        const el = spots[spot] as HTMLElement;
        const trade = line[i];
        if (!trade || !seen || (y - (below ? 0 : 48) < bottom && x - 40 < right)) {
          el.style.opacity = "0";
          return;
        }
        if (el.dataset.id !== trade.id) {
          el.dataset.id = trade.id;
          el.children[0].textContent = trade.coin;
          el.children[1].textContent = trade.resultAfterFees === null ? cancelled : signedPercent(trade.resultAfterFees, 1);
        }
        el.style.opacity = seen.toFixed(2);
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${below ? "14%" : "-114%"})`;
      });
    if (!moving) s.go(0, window.innerWidth < 900 ? 3.8 : 0.2);
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- redraw is new on every render
  }, [line, ready, moving, scene, cancelled]);

  useEffect(() => {
    scene.current?.choose(chosen);
    redraw();
  });

  useEffect(() => {
    const el = root.current;
    if (!el || !moving) return;
    let frame = 0;
    const step = () => {
      frame = requestAnimationFrame(step);
      const box = el.getBoundingClientRect();
      const long = box.height - window.innerHeight;
      const p = long > 10 ? clamp01(-box.top / long) : 0;
      const tall = window.innerWidth < 900;
      // Over the line, down through the line, under it, and back up to the middle.
      const first = tall ? 3.8 : 0.85;
      const high = tall ? 3.8 : 1.9;
      const eye = p < 0.3 ? mix(first, high, smooth(ramp(p, 0, 0.3))) : p < 0.62 ? mix(high, tall ? -2.9 : -2.1, smooth(ramp(p, 0.34, 0.6))) : mix(tall ? -2.9 : -2.1, tall ? 1.6 : 0.5, smooth(ramp(p, 0.78, 0.96)));
      // Out along the top to the latest trade, and back underneath, past everything that lost.
      scene.current?.go(smooth(ramp(p, 0.06, 0.4)) - smooth(ramp(p, 0.44, 0.86)), eye);
      const beats = words.current?.children;
      if (!beats) return;
      const show = [1 - ramp(p, 0.07, 0.16), Math.min(ramp(p, 0.13, 0.18), 1 - ramp(p, 0.4, 0.45)), Math.min(ramp(p, 0.46, 0.51), 1 - ramp(p, 0.74, 0.79)), ramp(p, 0.8, 0.86)];
      show.forEach((v, i) => {
        const beat = beats[i] as HTMLElement | undefined;
        if (!beat) return;
        beat.style.opacity = v.toFixed(3);
        beat.style.visibility = v > 0 ? "visible" : "hidden";
        beat.style.transform = `translateY(${((1 - v) * (i ? 24 : -40)).toFixed(1)}px)`;
      });
    };
    const near = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame(step);
    });
    near.observe(el);
    const aim = (e: PointerEvent) => {
      if (e.pointerType === "mouse") scene.current?.look((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", aim, { passive: true });
    const beats = words.current;
    return () => {
      near.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", aim);
      for (const b of beats?.children ?? []) b.removeAttribute("style");
    };
  }, [moving, scene, has]);

  return (
    <header ref={root} className="sea" data-has={has || undefined}>
      <div className="sea-pin">
        <StillSea line={line} />
        <canvas
          ref={canvas}
          aria-hidden
          className={`sea-canvas ${ready ? "opacity-100" : "opacity-0"} ${has ? "cursor-pointer" : ""}`}
          onClick={(e) => {
            const id = scene.current?.pick(e.clientX - e.currentTarget.getBoundingClientRect().left);
            const trade = line.find((x) => x.id === id);
            if (trade) onPick(trade);
          }}
        />
        <div ref={names} aria-hidden className={`sea-names num ${ready ? "" : "hidden"}`}>
          {Array.from({ length: SPOTS }, (_, i) => (
            <span key={i} style={{ opacity: 0 }}>
              <b />
              <i />
            </span>
          ))}
        </div>
        <div aria-hidden className="sea-shade" />
        {tag && <div className="shell sea-tag">{tag}</div>}
        <div ref={words} className="shell sea-words">
          <div className="sea-title">{children}</div>
          {has &&
            (["up", "down", "end"] as const).map((k) => (
              <div key={k} className={`sea-beat sea-${k}`}>
                <p className="big sea-line">{t[k][0]}</p>
                <p className="lead mt-3 max-w-[34ch]">{t[k][1]}</p>
                {k === "end" && (
                  <a href="#replay" className="btn btn-solid mt-6">
                    {t.replay}
                  </a>
                )}
              </div>
            ))}
        </div>
        {has && (
          <a href="#list" className="link sea-skip">
            {t.list}
          </a>
        )}
      </div>
    </header>
  );
}
