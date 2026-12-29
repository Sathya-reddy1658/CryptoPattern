"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { stage } from "@/components/stage/stage-state";
import { useDevice } from "@/lib/ui/capable";
import { useMotionAllowed } from "@/lib/ui/motion";
import { follow, placeOf } from "@/lib/ui/place";
import { clamp01 } from "@/lib/ui/trade";

const Stage = dynamic(() => import("@/components/stage/stage"), { ssr: false });
const StageContext = createContext({ live: false });

/** `live` is true when the scroll story can run: 3D works and motion is allowed. */
export const useStage = () => useContext(StageContext);

/** Holds the 3D canvas, smooth scrolling and the cursor light, and tells the stage where the page is. */
export function StageHost({ className, children }: { className: string; children: ReactNode }) {
  const device = useDevice();
  const moving = useMotionAllowed();
  const live = Boolean(device?.webgl) && moving;
  const [running, setRunning] = useState(false);
  const [ready, setReady] = useState(false);
  const [mount, setMount] = useState(false);
  const shell = useRef<HTMLDivElement>(null);

  // The first screens have no 3D. It loads once the opening trade has played, or as soon as somebody scrolls on.
  useEffect(() => {
    if (!live) return;
    const go = () => {
      if (window.scrollY > window.innerHeight * 0.25) setMount(true);
    };
    const timer = setTimeout(() => setMount(true), 8000);
    window.addEventListener("scroll", go, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", go);
    };
  }, [live]);

  useEffect(() => {
    if (!live || device?.light) return;
    const lenis = new Lenis({ lerp: 0.11, anchors: { offset: 40 } });
    lenis.on("scroll", ScrollTrigger.update);
    const step = (seconds: number) => lenis.raf(seconds * 1000);
    // Scrolls first, then every section reads its new place.
    gsap.ticker.add(step, false, true);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(step);
      lenis.destroy();
    };
  }, [live, device]);

  useEffect(() => {
    if (!moving) return;
    const root = document.documentElement;
    let resting = 0;
    let goal = 0;
    const aim = (e: PointerEvent) => {
      stage.aim = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
      root.style.setProperty("--mx", `${e.clientX}px`);
      root.style.setProperty("--my", `${e.clientY}px`);
      goal = 1;
      clearTimeout(resting);
      if (e.pointerType !== "mouse") resting = window.setTimeout(() => (goal = 0), 1200);
    };
    const tap = (e: PointerEvent) => {
      aim(e);
      stage.taps++;
    };
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null || goal === 1) return;
      stage.aim = { x: Math.max(-1, Math.min(1, e.gamma / 28)), y: Math.max(-1, Math.min(1, (e.beta - 45) / 32)) };
    };
    const ease = () => void (stage.touch += (goal - stage.touch) * 0.08);
    const leave = () => void (goal = 0);
    window.addEventListener("pointermove", aim, { passive: true });
    window.addEventListener("pointerdown", tap, { passive: true });
    window.addEventListener("deviceorientation", tilt);
    root.addEventListener("pointerleave", leave);
    gsap.ticker.add(ease);
    return () => {
      clearTimeout(resting);
      window.removeEventListener("pointermove", aim);
      window.removeEventListener("pointerdown", tap);
      window.removeEventListener("deviceorientation", tilt);
      root.removeEventListener("pointerleave", leave);
      gsap.ticker.remove(ease);
    };
  }, [moving]);

  useEffect(() => {
    if (!live) return;
    const story = document.getElementById("story");
    const after = document.getElementById("signals");
    if (!story || !after) return;
    let shown = false;
    let faded = "";
    const end = document.getElementById("sunrise");
    const track = () => {
      const h = window.innerHeight;
      const top = placeOf(story).top;
      const left = placeOf(after).top;
      const swap = h * 0.55;
      stage.inStory = top <= swap;
      stage.enter = clamp01((swap - top) / swap);
      const rise = end ? clamp01((h - placeOf(end).top) / (h * 0.7)) : 0;
      stage.dawn = rise;
      if (rise > 0) stage.inStory = false;
      const now = (stage.inStory && left > -h * 0.1) || rise > 0;
      if (now !== shown) setRunning((shown = now));
      const seen = Math.max(rise, stage.enter * clamp01((left + h * 0.1) / (h * 0.8))).toFixed(3);
      if (shell.current && seen !== faded) {
        shell.current.style.opacity = faded = seen;
        shell.current.style.visibility = seen === "0.000" ? "hidden" : "";
      }
    };
    const leave = follow(...[story, after, end].filter((el) => el !== null));
    gsap.ticker.add(track);
    return () => {
      leave();
      gsap.ticker.remove(track);
      stage.dawn = 0;
      stage.inStory = false;
    };
  }, [live]);

  // Movement that runs on the clock rests while its section is far from the screen.
  useEffect(() => {
    const watch = new IntersectionObserver((seen) => seen.forEach((e) => e.target.toggleAttribute("data-far", !e.isIntersecting)), { rootMargin: "40% 0px" });
    document.querySelectorAll("main section").forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, []);

  return (
    <StageContext value={{ live }}>
      <div aria-hidden className="backdrop">
        <div className="backdrop-grid" />
        <div ref={shell} className="absolute inset-0">
          <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
            {mount && device && <Stage light={device.light} running={running} onReady={() => setReady(true)} />}
          </div>
        </div>
        <div className="backdrop-glow" />
      </div>
      <div aria-hidden className="grain" />
      <div className={className}>{children}</div>
    </StageContext>
  );
}
