import type { LiveInterval } from "@/lib/contracts";
import { AIMS, DEFAULT_AIM } from "@/lib/paper/simple";
import type { Sizing } from "@/lib/paper/plan";
import { createStore } from "@/lib/ui/store";
import type { Studies } from "./draw";

export type Mode = "simple" | "full";

/** What this device remembers about how someone likes to work. No trades. */
export const prefs = createStore<{ interval: LiveInterval; studies: Studies; leverage: number; sizing: Sizing; amount: string; mode: Mode; aim: number; keys: boolean }>("cp.paper.view", {
  interval: "15m",
  studies: { ema: false, bands: false, rsi: false, volume: true },
  leverage: 5,
  sizing: "risk",
  amount: "1",
  mode: "simple",
  aim: DEFAULT_AIM,
  keys: true,
});
export const savedAim = () => (AIMS as readonly number[]).find((n) => n === prefs.get().aim) ?? DEFAULT_AIM;

/** Sizes in pixels. Limits keep the chart usable, also when the window becomes smaller later. */
export const LIMITS = { coins: [168, 340], ticket: [320, 520], desk: [120, 640] } as const;
export type Panel = keyof typeof LIMITS;
export const LAYOUT = { coins: 216, ticket: 372, desk: 212, coinsOpen: true, deskOpen: true };
export const layout = createStore("cp.paper.layout", LAYOUT);

/** The guide is offered once. `at` is only set while it runs. */
export const guideStore = createStore<{ offered: boolean }>("cp.paper.guide", { offered: false });
