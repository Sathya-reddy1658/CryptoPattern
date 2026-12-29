import { useEffect, useEffectEvent, type RefObject } from "react";
import type { LiveInterval } from "@/lib/contracts";
import { stopTooClose } from "@/lib/paper/simple";
import type { ChartControls } from "./chart";
import type { Order } from "./order";
import { prefs } from "./prefs";

interface Keys<T extends LiveInterval> {
  order: Order;
  /** An order can be placed now. */
  ready: boolean;
  onPlace: () => void;
  chart: RefObject<ChartControls | null>;
  times: readonly T[];
  onInterval: (interval: T) => void;
  /** Something lies over the chart and has its own keys. */
  off: boolean;
}

/** Single keys for people who trade by keyboard. Never while typing, and they can be switched off in the menu. */
export function useDeskKeys<T extends LiveInterval>({ order, ready, onPlace, chart, times, onInterval, off }: Keys<T>) {
  const { keys } = prefs.use();
  const simple = order.mode === "simple";
  const press = (key: string): boolean => {
    if (off) return false;
    if (key === "l" || key === "s") {
      const side = key === "l" ? "long" : "short";
      if (simple) order.choose(side);
      else order.setDraft((old) => (old.side === side ? old : { ...old, side, stop: "", targets: [], signalId: null }));
    } else if (key === "Enter") {
      if (!ready || order.plan.problem || (simple && (!order.chosen || stopTooClose(order.draft, order.plan)))) return false;
      onPlace();
    } else if (key === "Escape") {
      if (simple && !order.chosen) return false;
      order.clear();
    } else if (times[Number(key) - 1]) onInterval(times[Number(key) - 1]);
    else if (key === "+" || key === "=") chart.current?.zoom(0.74);
    else if (key === "-") chart.current?.zoom(1.35);
    else if (key === "n") chart.current?.latest();
    else return false;
    return true;
  };
  const pressed = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const at = e.target as HTMLElement;
    if (at.closest?.("input, select, textarea, [contenteditable], [popover], dialog, [role=dialog]") || document.querySelector(":popover-open")) return;
    // Enter belongs to the button that has the focus. An edge of the shape has no use for it, so pull and Enter places.
    if (e.key === "Enter" && at.closest?.("button:not([role=slider]), a, summary, [role=separator]")) return;
    if (press(e.key.length === 1 ? e.key.toLowerCase() : e.key)) e.preventDefault();
  });
  useEffect(() => {
    if (keys === false) return;
    const go = (e: KeyboardEvent) => pressed(e);
    window.addEventListener("keydown", go);
    return () => window.removeEventListener("keydown", go);
  }, [keys]);
}
