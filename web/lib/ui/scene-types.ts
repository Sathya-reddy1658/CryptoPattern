import type { ChartData, Tone } from "@/components/chart/live-chart";

type Kinds =
  | { kind: "chart"; chart: ChartData }
  | { kind: "pair"; charts: { name: string; chart: ChartData }[] }
  | { kind: "bars"; rows: { label: string; value: number; show: string; tone: Tone }[] }
  | { kind: "dots"; cases: number; worked: number; failed: number; chance: number; words: { cases: string; worked: string; failed: string; unclear: string; chance: string } }
  | { kind: "lines"; lines: string[] }
  | { kind: "days"; total: number; stops: { leverage: number; move: number; days: number }[]; words: { leverage: string; result: string } }
  | { kind: "size"; risk: number; costs: number; words: { trade: string; loss: string; stop: string } }
  | { kind: "build"; low: number; high: number; start: { open: number; high: number; low: number; close: number }; words: Record<"open" | "high" | "low" | "close" | "green" | "red", string> }
  | { kind: "toss"; words: { run: string; again: string } }
  | { kind: "hide"; chart: ChartData; words: { next: string; reset: string } };

export type Scene = Kinds & { title?: string; note?: string };
export type SceneOf<K extends Scene["kind"]> = Extract<Scene, { kind: K }>;
