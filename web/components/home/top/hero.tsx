"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Locale } from "@/lib/contracts";
import { useDevice } from "@/lib/ui/capable";
import { fill } from "@/lib/ui/fill";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { useMotionAllowed } from "@/lib/ui/motion";
import { away, EXAMPLE, place, price, Wander } from "./example";
import type { Surface } from "./surface";
import { Lit } from "@/components/ui/lit";

/** The still picture behind the words shows this second, so the moving one takes over without a jump. */
const START = 4;
const first = new Wander();
const firstLine = first.line();
const firstPrice = first.past[59];

/** The first screen: the promise, one example signal on glass, and a surface of light that answers the mouse. */
export function Hero({ topic, words: w, locale }: { topic: string; words: HomeWords["top"]; locale: Locale }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const pull = useRef<HTMLAnchorElement>(null);
  const device = useDevice();
  const moving = useMotionAllowed();

  useEffect(() => {
    const [box, picture] = [root.current, canvas.current];
    if (!box || !picture || !moving || !device) return;
    const mouse = { x: 0, y: 0 };
    const light = { x: box.clientWidth * 0.7, y: box.clientHeight * 0.4 };
    const lit = { ...light };
    let [hover, moved, seen, gone] = [0, false, true, false];
    let frame = 0;
    let last = 0;
    let time = START;
    let surface: Surface | null = null;
    // Slow pictures make the drawing coarser, step by step. If that does not help, something else sets the pace, such as
    // a battery saver that halves it: then the drawing goes back to full quality and stays there.
    let density = Math.min(device.light ? 1.5 : 1.75, window.devicePixelRatio);
    const full = density;
    const pace = { count: 0, sum: 0, before: 0, settled: false };

    const fit = () => surface?.resize(box.clientWidth, box.clientHeight, density);
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const step = Math.min(0.05, (now - last) / 1000 || 0);
      if (!pace.settled && now - last < 250) {
        pace.sum += now - last;
        if (++pace.count === 60) {
          const mean = pace.sum / 60;
          if (pace.before && mean > pace.before * 0.9) {
            density = full;
            pace.settled = true;
            fit();
          } else if (mean > 22 && density > 0.8) {
            pace.before = mean;
            density = Math.max(0.8, density * 0.75);
            fit();
          } else pace.settled = mean > 22;
          pace.count = pace.sum = 0;
        }
      }
      last = now;
      time += step;
      if (moved) {
        moved = false;
        surface?.aim(mouse.x, mouse.y);
      }
      surface?.draw(time, step, mouse, hover);
      const ease = 1 - Math.pow(0.88, step * 60);
      lit.x += (light.x - lit.x) * ease;
      lit.y += (light.y - lit.y) * ease;
      if (glow.current) glow.current.style.transform = `translate3d(${lit.x.toFixed(1)}px, ${lit.y.toFixed(1)}px, 0)`;
    };
    const run = () => {
      cancelAnimationFrame(frame);
      last = performance.now();
      if (seen && !document.hidden) frame = requestAnimationFrame(loop);
    };

    // The words paint first. The 3D code loads after them and takes over from the still picture.
    const soon = window.setTimeout(async () => {
      if (!device.webgl) return;
      const { Surface: Made } = await import("./surface");
      if (gone) return;
      surface = new Made(picture, device.light);
      fit();
      surface.draw(time, 0, mouse, 0);
      box.dataset.live = "";
    }, 60);

    const point = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const b = box.getBoundingClientRect();
      light.x = e.clientX - b.left;
      light.y = e.clientY - b.top;
      mouse.x = (light.x / b.width) * 2 - 1;
      mouse.y = -((light.y / b.height) * 2 - 1);
      hover = 1;
      moved = true;
      const c = card.current;
      if (c && b.width > 820) {
        const at = c.getBoundingClientRect();
        c.style.setProperty("--ry", `${(-14 + mouse.x * 9).toFixed(2)}deg`);
        c.style.setProperty("--rx", `${(6 + mouse.y * 7).toFixed(2)}deg`);
        c.style.setProperty("--gx", `${(e.clientX - at.left).toFixed(0)}px`);
        c.style.setProperty("--gy", `${(e.clientY - at.top).toFixed(0)}px`);
      }
      const m = pull.current;
      if (m) {
        // Its own pull is taken off again, or the button would chase itself.
        const at = m.getBoundingClientRect();
        const now = new DOMMatrixReadOnly(getComputedStyle(m).transform);
        const [dx, dy] = [e.clientX - (at.left - now.e + at.width / 2), e.clientY - (at.top - now.f + at.height / 2)];
        m.style.transform = Math.hypot(dx, dy) < 140 ? `translate(${(dx * 0.22).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px)` : "";
      }
    };
    const leave = () => {
      hover = 0;
      if (pull.current) pull.current.style.transform = "";
    };
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      run();
    });
    const size = new ResizeObserver(fit);
    watch.observe(box);
    size.observe(box);
    box.addEventListener("pointermove", point, { passive: true });
    box.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", run);
    return () => {
      gone = true;
      window.clearTimeout(soon);
      cancelAnimationFrame(frame);
      watch.disconnect();
      size.disconnect();
      box.removeEventListener("pointermove", point);
      box.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", run);
      delete box.dataset.live;
      surface?.dispose();
    };
  }, [device, moving]);

  const chip = (tone: "loss" | "win", text: string) => <span className={`top-chip top-chip-${tone}`}>{text}</span>;
  return (
    <section ref={root} id="top" className="top" aria-labelledby="top-title" data-quiet-cursor>
      <div aria-hidden className="top-still" />
      <canvas ref={canvas} aria-hidden className="top-canvas" />
      <div ref={glow} aria-hidden className="top-glow" />
      <div aria-hidden className="top-veil" />
      <div className="shell top-in">
        <div className="top-words">
          <p className="top-label">
            <i aria-hidden />
            {w.label}
          </p>
          <h1 id="top-title" className="wide-title top-title">
            <span className="sr-only">{topic} </span>
            {w.headline.map((line, i) => (
              <span key={line} className="top-line" style={{ "--i": i } as CSSProperties}>
                <span>
                  <Lit text={line} />
                </span>{" "}
              </span>
            ))}
          </h1>
          <p className="top-sub">{w.sub}</p>
          <div className="top-ways">
            <Link ref={pull} href={href(locale, "/signals")} className="pill pill-fire">
              {w.signal}
              <span aria-hidden className="pill-arrow">
                →
              </span>
            </Link>
            <Link href={href(locale, "/academy")} className="pill pill-glass">
              {w.lessons}
            </Link>
          </div>
        </div>
        <div className="top-stage">
          <div ref={card} className="top-card" data-keep-clear>
            <div className="top-row">
              <span className="top-tag">{w.example}</span>
              <span className="top-tag">{EXAMPLE.timeframe}</span>
            </div>
            <p className="top-pair">
              {EXAMPLE.pair} <small>LONG</small>
            </p>
            <Ticking note={w.note} run={moving} />
            <dl className="top-levels">
              <div className="top-take">
                <dt>{w.take}</dt>
                <dd>{price(EXAMPLE.target)}</dd>
              </div>
              <div>
                <dt>{w.buy}</dt>
                <dd>{price(EXAMPLE.entry)}</dd>
              </div>
              <div className="top-out">
                <dt>{w.out}</dt>
                <dd>{price(EXAMPLE.stop)}</dd>
              </div>
            </dl>
            <div aria-hidden className="top-bar" style={{ "--buy": `${place(EXAMPLE.entry).toFixed(1)}%` } as CSSProperties}>
              <i id="top-dot" style={{ left: `${place(firstPrice).toFixed(1)}%` }} />
            </div>
            <p className="top-row top-foot">
              <span>{fill(w.ifWrong, { x: away(EXAMPLE.stop) })}</span>
              <span>{fill(w.ifRight, { x: away(EXAMPLE.target) })}</span>
            </p>
            {chip("loss", fill(w.loss, { x: away(EXAMPLE.stop) }))}
            {chip("win", w.three)}
          </div>
        </div>
      </div>
      <div className="shell top-end">
        <a href="#inside" className="top-scroll">
          {w.scroll}
        </a>
        <p>{w.made}</p>
      </div>
    </section>
  );
}

/** The example price. It wanders, and its figures roll into place. It rests when the card is off screen. */
function Ticking({ note, run }: { note: string; run: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !run) return;
    const wander = new Wander();
    const dot = document.getElementById("top-dot");
    let near = true;
    let rolling = 0;
    const roll = (text: string) => {
      window.clearInterval(rolling);
      let n = 0;
      rolling = window.setInterval(() => {
        if (figure.current) figure.current.textContent = [...text].map((c, i) => (i < n || i < text.length - 3 || /\D/.test(c) ? c : Math.floor(Math.random() * 10))).join("");
        if (++n > text.length) window.clearInterval(rolling);
      }, 45);
    };
    const watch = new IntersectionObserver(([e]) => void (near = e.isIntersecting));
    watch.observe(el);
    const timer = window.setInterval(() => {
      if (!near || document.hidden) return;
      const now = wander.next();
      const line = wander.line();
      const [area, edge] = el.querySelectorAll("path");
      area.setAttribute("d", `${line}L300 64L0 64Z`);
      edge.setAttribute("d", line);
      if (dot) dot.style.left = `${place(now).toFixed(1)}%`;
      roll(price(now));
    }, 1600);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(rolling);
      watch.disconnect();
    };
  }, [run]);
  return (
    <div ref={box}>
      <p className="top-price">
        <span ref={figure} aria-hidden>
          {price(firstPrice)}
        </span>
        <small>{note}</small>
      </p>
      <svg aria-hidden viewBox="0 0 300 64" preserveAspectRatio="none" className="top-spark">
        <defs>
          <linearGradient id="top-spark" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#ffc53d" stopOpacity=".35" />
            <stop offset="1" stopColor="#ffc53d" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${firstLine}L300 64L0 64Z`} fill="url(#top-spark)" />
        <path d={firstLine} fill="none" stroke="#ffc53d" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}
