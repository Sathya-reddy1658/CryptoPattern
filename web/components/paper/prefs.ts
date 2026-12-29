import type { LiveInterval } from "@/lib/contracts";
import type { Sizing } from "@/lib/paper/plan";
import { createStore } from "@/lib/ui/store";
import type { Studies } from "./draw";

/** What this device remembers about how someone likes to work. No trades. */
export const prefs = createStore<{ interval: LiveInterval; studies: Studies; leverage: number; sizing: Sizing; amount: string; keys: boolean }>("cp.paper.view3", {
  interval: "15m",
  studies: { ema: false, bands: false, rsi: false, volume: false },
  leverage: 1,
  sizing: "percent",
  amount: "25",
  keys: true,
});

/** Sizes in pixels. Limits keep the chart usable, also when the window becomes smaller later. */
export const LIMITS = { coins: [168, 340], ticket: [320, 520], desk: [120, 640] } as const;
export type Panel = keyof typeof LIMITS;
export const LAYOUT = { coins: 216, ticket: 360, desk: 236, coinsOpen: false, deskOpen: true };
export const layout = createStore("cp.paper.layout3", LAYOUT);
