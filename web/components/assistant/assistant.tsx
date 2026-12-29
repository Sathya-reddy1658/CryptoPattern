"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AssistantStatusResponse, Locale } from "@/lib/contracts";
import { assistantStatus } from "@/lib/ui/assistant";
import { accountStore, OPEN_ASSISTANT, REFRESH } from "@/lib/ui/store";
import { CandleFace } from "./candle";

// The panel and its words are only fetched when someone opens it.
const Panel = dynamic(() => import("./panel").then((m) => m.Panel), { ssr: false });

/** Things the button must never sit on: anything to press or fill in, and the risk text. */
const KEEP_CLEAR = "[data-keep-clear], main :is(a, button, input, select, textarea, summary), footer :is(a, button)";

/** The candle at the bottom left. It steps aside when it would cover something that matters. */
export function Assistant({ locale, words, test }: { locale: Locale; test: boolean; words: { label: string; open: string } }) {
  const [status, setStatus] = useState<AssistantStatusResponse | null>(null);
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const [near, setNear] = useState(false);
  const [aside, setAside] = useState(false);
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
      const b = button.current?.getBoundingClientRect();
      if (!b) return;
      // The button slides out to the left, so measure where it stands, not where it is.
      const left = 0;
      const right = 12 + b.width;
      const hit = [...document.querySelectorAll(KEEP_CLEAR)].some((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.left < right && r.right > left && r.top < b.bottom + 6 && r.bottom > b.top - 6;
      });
      setAside(hit);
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
          className={`fixed bottom-[calc(4.6rem+env(safe-area-inset-bottom))] left-3 z-40 flex min-h-14 items-center border border-gold/60 bg-[#14100a] px-2.5 py-1 text-base font-semibold shadow-[0_10px_34px_#000] transition-[translate,opacity] duration-300 lg:bottom-5 ${aside && !near ? "pointer-events-none -translate-x-[130%] opacity-0" : ""}`}
        >
          <CandleFace awake={near} className="h-11 w-8" />
          <span aria-hidden className={`overflow-hidden whitespace-nowrap transition-[max-width,padding] duration-300 ${near ? "max-w-24 pl-2 pr-1.5" : "max-w-0"}`}>
            {words.label}
          </span>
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
