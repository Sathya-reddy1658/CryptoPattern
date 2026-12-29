"use client";

import { useEffect, useRef } from "react";

/** Where am I, and what comes next? One block per part, under the menu. */
export function Track({ stops, label, next }: { stops: { id: string; name: string }[]; label: string; next: string }) {
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      const nav = bar.current;
      if (!nav) return;
      const line = window.innerHeight * 0.5;
      const tops = stops.map((s) => document.getElementById(s.id)?.closest("section, header, article > div")?.getBoundingClientRect().top ?? Infinity);
      const here = Math.max(0, tops.findLastIndex((t) => t <= line));
      nav.querySelectorAll("li").forEach((li, i) => (li.dataset.at = i < here ? "past" : i === here ? "here" : "next"));
      const [now, then] = nav.querySelectorAll("p span");
      now.textContent = stops[here].name;
      then.textContent = stops[here + 1] ? `${next}: ${stops[here + 1].name}` : "";
    };
    const soon = () => void (frame ||= requestAnimationFrame(look));
    look();
    window.addEventListener("scroll", soon, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", soon);
    };
  }, [stops, next]);
  return (
    <nav ref={bar} aria-label={label} className="track">
      <ol>
        {stops.map((s, i) => (
          <li key={s.id} data-at={i ? "next" : "here"}>
            <a href={`#${s.id}`} aria-label={s.name} />
          </li>
        ))}
      </ol>
      <p aria-hidden>
        <span>{stops[0].name}</span>
        <span>{stops[1] ? `${next}: ${stops[1].name}` : ""}</span>
      </p>
    </nav>
  );
}
