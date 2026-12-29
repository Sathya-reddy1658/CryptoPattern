"use client";

import { useCallback, useEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { motionAllowed } from "@/lib/ui/motion";

/** For the control that takes the place of the held button: the key that is still down must not press it too. */
export const stillHeld = (e: KeyboardEvent) => {
  if (e.repeat) e.preventDefault();
};

/** Keyboard readers stay where they were when the held button is replaced. */
export const takeFocus = (el: HTMLElement | null) => el?.focus({ preventScroll: true });

/** A button that works while it is held. Letting go runs it back. Keys work too, and a plain click from assistive technology finishes it. */
export function useHold({ ms, onFrame, onDone, onLet }: { ms: number; onFrame: (part: number) => void; onDone: () => void; onLet?: () => void }) {
  const run = useRef({ part: 0, dir: 0, last: 0, frame: 0, done: false });
  const calls = useRef({ onFrame, onDone, onLet });
  useEffect(() => {
    calls.current = { onFrame, onDone, onLet };
  });
  const step = useCallback(function tick(t: number) {
    const r = run.current;
    const passed = Math.min(60, t - (r.last || t));
    r.last = t;
    r.part = Math.min(1, Math.max(0, r.part + (r.dir * passed) / ms));
    calls.current.onFrame(r.part);
    if (r.part === 1 && r.dir > 0) {
      r.done = true;
      r.dir = 0;
      calls.current.onDone();
    } else if (r.dir > 0 || r.part > 0) r.frame = requestAnimationFrame(tick);
    else r.dir = 0;
  }, [ms]);
  const go = useCallback((dir: 1 | -2) => {
    const r = run.current;
    if (r.done || r.dir === dir) return;
    if (dir < 0 && r.dir <= 0) return;
    r.dir = dir;
    r.last = 0;
    cancelAnimationFrame(r.frame);
    if (dir < 0) calls.current.onLet?.();
    r.frame = requestAnimationFrame(step);
  }, [step]);
  const finish = useCallback(() => {
    const r = run.current;
    if (r.done) return;
    cancelAnimationFrame(r.frame);
    Object.assign(r, { part: 1, dir: 0, done: true });
    calls.current.onFrame(1);
    calls.current.onDone();
  }, []);
  const reset = useCallback(() => {
    cancelAnimationFrame(run.current.frame);
    run.current = { part: 0, dir: 0, last: 0, frame: 0, done: false };
    calls.current.onFrame(0);
  }, []);
  useEffect(() => {
    const r = run;
    return () => cancelAnimationFrame(r.current.frame);
  }, []);
  const press = () => (motionAllowed() ? go(1) : finish());
  const isKey = (e: KeyboardEvent) => e.key === " " || e.key === "Enter";
  return {
    finish,
    reset,
    hold: {
      type: "button" as const,
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        press();
      },
      onPointerUp: () => go(-2),
      onPointerCancel: () => go(-2),
      onKeyDown: (e: KeyboardEvent) => {
        if (!isKey(e)) return;
        e.preventDefault();
        if (!e.repeat) press();
      },
      onKeyUp: (e: KeyboardEvent) => isKey(e) && go(-2),
      onBlur: () => go(-2),
      // Pointers and keys are handled above, so a click without either comes from a screen reader.
      onClick: (e: MouseEvent) => e.detail === 0 && finish(),
      onContextMenu: (e: MouseEvent) => e.preventDefault(),
    },
  };
}
