"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { PatternCard } from "@/components/patterns/library";
import type { BoardCopy } from "@/components/signals/board-card";
import type { Locale } from "@/lib/contracts";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { useNear } from "@/lib/ui/near";
import { Lit } from "./top/wide-title";
import { AcademyRoom, PaperRoom, PatternRoom, ProRoom, SignalRoom, ToolsRoom } from "./rooms";

const ROOMS = ["signals", "paper", "patterns", "academy", "tools", "pro"] as const;
type RoomId = (typeof ROOMS)[number];

/** Light of each door. */
const LIGHT: Record<RoomId, string> = { signals: "#3ec5ff", paper: "#19f58c", patterns: "#a88bff", academy: "#ff6b1a", tools: "#ff4a68", pro: "#ffc53d" };
/** The sign on a closed door. */
const SIGN: Record<RoomId, string> = {
  signals: "M4 8h32M4 18h32M4 28h32M20 3v30",
  paper: "M8 6v24M8 12v12M20 3v22M20 8v11M32 10v24M32 16v11",
  patterns: "M3 30 13 10l7 11 7-11 10 20",
  academy: "M3 32h9v-8h9v-8h9V8h8",
  tools: "M5 28a16 16 0 1 1 30 0M20 24l8-11",
  pro: "m20 4 4.7 10.4 11.3 1.1-8.500 7.500 2.500 11L20 28.200 10 34l2.500-11L4 15.500l11.300-1.100z",
};

/** Six doors in a row. The one you pick swings open into a room; the others fold up beside it. */
export function Platform({ copy, words: w, board, patterns, pro, locale }: { copy: HomeCopy["platform"]; words: HomeWords["board"]; board: BoardCopy; patterns: PatternCard[]; pro: { rows: { name: string; pro: string }[]; price: string }; locale: Locale }) {
  const [open, setOpen] = useState<RoomId>("signals");
  const [seen, setSeen] = useState<RoomId[]>(["signals"]);
  const house = useRef<HTMLDivElement>(null);
  const near = useNear(house);
  const wait = useRef(0);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const go = (id: RoomId) => {
    window.clearTimeout(wait.current);
    setOpen(id);
    setSeen((old) => (old.includes(id) ? old : [...old, id]));
  };
  /** A mouse that rests on a door opens it. One that only passes does not. */
  const rest = (e: PointerEvent, id: RoomId) => {
    window.clearTimeout(wait.current);
    if (e.pointerType === "mouse" && id !== open && window.matchMedia("(min-width: 1280px)").matches) wait.current = window.setTimeout(() => go(id), 190);
  };
  const of = (id: string) => copy.panels.find((p) => p.id === id)!;
  const text = (id: RoomId) => {
    if (id === "paper") return { title: w.paper.title, line: w.paper.line, to: "/paper-trading?symbol=BTCUSDT", button: w.paper.open };
    const p = of(id);
    return { title: p.title, line: id === "pro" ? w.proLine : p.line, to: p.button.href, button: p.button.label };
  };
  const scene = (id: RoomId) => {
    const on = open === id && near;
    if (id === "signals") return <SignalRoom board={board} w={w} />;
    if (id === "paper") return <PaperRoom on={on} w={w.paper} />;
    if (id === "patterns") return <PatternRoom on={on} patterns={patterns} w={w} />;
    if (id === "academy") return <AcademyRoom w={w.candle} />;
    if (id === "tools") return <ToolsRoom w={w} />;
    return <ProRoom w={w.vault} {...pro} />;
  };
  return (
    <section id="inside" aria-labelledby="platform-title" className="rooms">
      <div className="shell">
        <div className="rooms-head">
          <h2 id="platform-title" className="wide-title">
            {copy.title
              .replace(/\S+$/, "*$&*")
              .split(/(?<=\.) /)
              .map((line) => (
                <span key={line} className="inline-block">
                  <Lit text={line} />
                  &nbsp;
                </span>
              ))}
          </h2>
          <p className="rooms-sub">{w.sub}</p>
        </div>
        <div ref={house} className="house mt-9" style={{ "--light": LIGHT[open] } as CSSProperties}>
          {ROOMS.map((id) => {
            const t = text(id);
            const on = open === id;
            return (
              <article key={id} className="door" data-on={on} style={{ "--room": LIGHT[id] } as CSSProperties} onPointerEnter={(e) => rest(e, id)} onPointerLeave={() => window.clearTimeout(wait.current)}>
                <h3 className="door-title">
                  <button type="button" aria-expanded={on} aria-controls={`room-${id}`} onClick={() => go(id)} className="door-face">
                    <span className="door-name">{t.title}</span>
                    <svg viewBox="0 0 40 36" aria-hidden className="door-sign" fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
                      <path d={SIGN[id]} />
                    </svg>
                  </button>
                </h3>
                <div id={`room-${id}`} className="door-inside" inert={!on}>
                  <div className="door-room">
                    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
                      <div>
                        <p aria-hidden className="door-big max-xl:hidden">
                          {t.title}
                        </p>
                        <p className="text-lg xl:mt-2">{t.line}</p>
                      </div>
                      <Link href={href(locale, t.to)} className="pill pill-fire door-way-wide">
                        {t.button}
                        <span aria-hidden className="pill-arrow">
                          →
                        </span>
                      </Link>
                    </header>
                    <div className="door-scene">{seen.includes(id) && scene(id)}</div>
                    <Link href={href(locale, t.to)} className="pill pill-fire door-way-small">
                      {t.button}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
          <div aria-hidden className="house-floor" />
        </div>
      </div>
    </section>
  );
}
