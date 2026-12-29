"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { AssistantStatusResponse, Locale } from "@/lib/contracts";
import { assistantStatus } from "@/lib/ui/assistant";
import { accountStore, OPEN_ASSISTANT, REFRESH } from "@/lib/ui/store";
import { Candle } from "./candle";
import "./assistant.css";

// The panel and its words are only fetched when someone opens it.
const Panel = dynamic(() => import("./panel").then((m) => m.Panel), { ssr: false });

/** Things the button must never sit on, besides words: anything to press or fill in, and the risk text. */
const KEEP_CLEAR = "[data-keep-clear], a, button, input, select, textarea, summary, label";
const crosses = (a: DOMRect, b: { left: number; right: number; top: number; bottom: number }) => a.width > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** The space the full button takes, in pixels. The Hinglish name is longer. */
const FULL = { width: { en: 84, hinglish: 112 }, height: 86, edge: 12 };

/** True when words or controls of the page lie under this part of the screen. */
function taken(area: { left: number; right: number; top: number; bottom: number }): boolean {
  const seen = new Set<Element>();
  // The last column and row lie on the far edge, so nothing slips in at the side.
  const steps = (from: number, to: number, size: number) => {
    const n = Math.max(1, Math.ceil((to - from - 4) / size));
    return Array.from({ length: n + 1 }, (_, i) => from + 2 + ((to - from - 4) * i) / n);
  };
  const across = steps(area.left, area.right, 28);
  for (const y of steps(area.top, area.bottom, 20))
    for (const x of across)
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

/** The candle at the bottom right, standing on its name. Where it would cover something, it folds into a slim candle in the page margin. */
export function Assistant({ locale, words, test }: { locale: Locale; test: boolean; words: { label: string; open: string } }) {
  const [status, setStatus] = useState<AssistantStatusResponse | null>(null);
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [near, setNear] = useState(false);
  /** Null: the full button. A number: the slim tab, this many pixels higher. Infinity: no free place on this screen, or not looked yet. */
  const [tab, setTab] = useState<number | null>(Infinity);
  const [focus, setFocus] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const { signedIn, pro } = accountStore.use();
  const path = usePathname();
  /** Where the keyboard was before the panel opened. */
  const from = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) from.current = document.activeElement as HTMLElement | null;
  }, [open]);
  const close = useCallback(() => {
    setOpen(false);
    setTimeout(() => (from.current?.isConnected && from.current !== document.body && from.current.offsetParent ? from.current : button.current)?.focus(), 0);
  }, []);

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
      if (!taken({ left: right - FULL.edge - FULL.width[locale] - 6, right, top: bottom - FULL.height - 6, bottom: bottom + 6 })) return setTab(null);
      const [width, height] = wide ? [38, 116] : [19, 92];
      for (let up = 0; up <= 320 && bottom - up - height > 90; up += 40) if (!taken({ left: right - width, right, top: bottom - up - height, bottom: bottom - up })) return setTab(up);
      setTab(Infinity);
    };
    // Only once the page stands still: asking what lies under the button is expensive while it moves.
    const soon = () => {
      clearTimeout(wait);
      wait = window.setTimeout(look, 200);
    };
    soon();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    // Forms can appear without any scrolling: the page then changes its height, or somebody pressed something.
    const size = new ResizeObserver(soon);
    size.observe(document.body);
    document.addEventListener("click", soon);
    return () => {
      clearTimeout(wait);
      size.disconnect();
      document.removeEventListener("click", soon);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [there, open, locale]);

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
          style={{ "--w": `${FULL.width[locale]}px`, ...(tab && tab !== Infinity && { translate: `0 ${-tab}px` }) } as CSSProperties}
        >
          <Candle state={near ? "near" : "rest"} className="ask-face" />
          <span aria-hidden className="ask-name">
            {words.label}
          </span>
        </button>
      )}
      {used && (
        <Panel
          test={test}
          name={words.label}
          left={/\/paper-trading(\/|$)/.test(path)}
          locale={locale}
          open={open}
          status={status}
          onStatus={setStatus}
          focus={focus}
          onClose={close}
        />
      )}
    </>
  );
}
