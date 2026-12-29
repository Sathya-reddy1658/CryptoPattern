"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AssistantStatusResponse, Locale } from "@/lib/contracts";
import { assistantStatus } from "@/lib/ui/assistant";
import { accountStore, OPEN_ASSISTANT, REFRESH } from "@/lib/ui/store";
import { CandleFace } from "./candle";

// The panel and its words are only fetched when someone opens it.
const Panel = dynamic(() => import("./panel").then((m) => m.Panel), { ssr: false });

/** Things the button must never sit on, besides words: anything to press or fill in, and the risk text. */
const KEEP_CLEAR = "[data-keep-clear], a, button, input, select, textarea, summary, label";
const crosses = (a: DOMRect, b: { left: number; right: number; top: number; bottom: number }) => a.width > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** The space the full button takes, in pixels. Matches `.ask-button` in the stylesheet. */
const FULL = { width: 76, height: 84, edge: 12 };

/** True when words or controls of the page lie under this part of the screen. */
function taken(area: { left: number; right: number; top: number; bottom: number }): boolean {
  const seen = new Set<Element>();
  for (let x = area.left + 2; x < area.right; x += 14)
    for (let y = area.top + 2; y < area.bottom; y += 10)
      for (const el of document.elementsFromPoint(x, y)) {
        if (seen.has(el)) continue;
        seen.add(el);
        if (el.closest("[data-ask]")) continue;
        if (el.closest(KEEP_CLEAR)) return true;
        for (const node of el.childNodes) {
          if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
          const words = document.createRange();
          words.selectNodeContents(node);
          if ([...words.getClientRects()].some((r) => crosses(r, area))) return true;
        }
      }
  return false;
}

/** The candle at the bottom right, with its name on it. Where it would cover something, it folds into a slim tab in the page margin. */
export function Assistant({ locale, words, test }: { locale: Locale; test: boolean; words: { label: string; open: string } }) {
  const [status, setStatus] = useState<AssistantStatusResponse | null>(null);
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [near, setNear] = useState(false);
  /** Null: the full button. A number: the slim tab, this many pixels higher. Infinity: no free place on this screen. */
  const [tab, setTab] = useState<number | null>(null);
  const [focus, setFocus] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const { signedIn, pro } = accountStore.use();

  const check = useCallback(async () => setStatus(await assistantStatus()), []);
  useEffect(() => {
    const go = () => void check();
    const later = setTimeout(go, 1200);
    window.addEventListener(REFRESH, go);
    return () => {
      clearTimeout(later);
      window.removeEventListener(REFRESH, go);
    };
  }, [check, signedIn, pro]);

  useEffect(() => {
    const go = () => {
      setUsed(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_ASSISTANT, go);
    return () => window.removeEventListener(OPEN_ASSISTANT, go);
  }, []);

  const there = status !== null;
  // Lets a page offer the assistant in its own menu only while it is there.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-assistant", there);
  }, [there]);
  useEffect(() => {
    if (!there || open) return;
    let wait = 0;
    const look = () => {
      wait = 0;
      const b = button.current;
      if (!b) return;
      // Measured for the full button, also while it is folded into the tab.
      const right = document.documentElement.clientWidth;
      const wide = window.innerWidth >= 1024;
      const bottom = window.innerHeight - parseFloat(getComputedStyle(b).bottom);
      if (!taken({ left: right - FULL.edge - FULL.width - 6, right, top: bottom - FULL.height - 6, bottom: bottom + 6 })) return setTab(null);
      const [width, height] = wide ? [38, 116] : [19, 92];
      for (let up = 0; bottom - up - height > 90; up += 28) if (!taken({ left: right - width, right, top: bottom - up - height, bottom: bottom - up })) return setTab(up);
      setTab(Infinity);
    };
    const soon = () => {
      if (!wait) wait = window.setTimeout(look, 120);
    };
    soon();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    // Forms can appear without any scrolling.
    const every = setInterval(soon, 1500);
    return () => {
      clearTimeout(wait);
      clearInterval(every);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [there, open]);

  if (!status) return null;
  return (
    <>
      {!open && (
        <button
          ref={button}
          type="button"
          data-ask
          aria-label={words.open}
          aria-haspopup="dialog"
          onPointerEnter={() => setNear(true)}
          onPointerLeave={() => setNear(false)}
          onFocus={() => setNear(true)}
          onBlur={() => setNear(false)}
          onPointerDown={() => setFocus(window.getSelection()?.toString().trim().slice(0, 300) ?? "")}
          onClick={() => {
            setUsed(true);
            setOpen(true);
          }}
          className={`ask-button ${tab === null ? "" : "ask-tab"} ${tab === Infinity && !near ? "ask-none" : ""}`}
          style={tab && tab !== Infinity ? { translate: `0 ${-tab}px` } : undefined}
        >
          <CandleFace awake={near} className="ask-face" />
          <span aria-hidden>{words.label}</span>
        </button>
      )}
      {used && (
        <Panel test={test}
          locale={locale}
          open={open}
          status={status}
          onStatus={setStatus}
          focus={focus}
          onClose={() => {
            setOpen(false);
            setTimeout(() => button.current?.focus(), 0);
          }}
        />
      )}
    </>
  );
}
