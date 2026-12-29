import type { Dispatch, SetStateAction } from "react";
import type { PaperResponse, PaperTrade } from "@/lib/contracts";
import type { PaperClient } from "@/lib/paper/client";
import { priceText, SHARES, type Draft, type Plan } from "@/lib/paper/plan";
import { shapeOfPlan, shapeOfTrade } from "@/lib/paper/shape";
import { atTargets, ifStopped } from "@/lib/paper/simple";
import type { Handle } from "./chart";
import type { ChartMark, ChartShape } from "./draw";
import { usdt, whole } from "./format";
import type { PaperHost } from "./host";
import type { Order } from "./order";
import { put, type PaperWords } from "./words";

/** Lines of a running trade, while they are dragged and until the change is saved. */
export type Moving = Record<string, number>;

interface Input {
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  plan: Plan;
  /** The running trade or waiting order that is on the chart. */
  shown: PaperTrade | null;
  moving: Moving;
  setMoving: Dispatch<SetStateAction<Moving>>;
  act: PaperHost["act"];
  /** The simple panel always has a stop and a target, so its lines cannot be removed. */
  simple?: boolean;
  /** Something was moved and saved. */
  onMoved?: (what: "stop" | "target" | "order", id: string) => void;
  words: PaperWords;
}

/** Every line on the chart: the trade being planned, and the one that runs. */
export function linesOf({ draft, setDraft, plan, shown, moving, setMoving, act, simple = false, onMoved, words: w }: Input): Handle[] {
  const edit = (next: Partial<Draft>) => setDraft((old) => ({ ...old, ...next }));
  const handles: Handle[] = [];
  /** A single target needs no number. */
  const named = (n: number, of: number) => (of > 1 ? put(w.target, { n }) : w.aim);
  const wins = (n: number, of: number) => (of > 1 ? put(w.edge.target, { n }) : w.edge.make);
  /** What the trade ends with at the stop. A stop beyond the entry makes money. The currency is said here, once. */
  const atStop = (result: number) => (result < 0 ? { text: w.edge.lose, detail: `${whole(-result)} USDT` } : { text: w.edge.safe, detail: `${whole(result)} USDT` });
  const planning = draft.stop !== "" || draft.targets.length > 0 || draft.type !== "market";
  if (planning && plan.entry !== null) {
    const typed = Number(draft.price);
    if (draft.type === "market") handles.push({ id: "d:entry", price: plan.entry, tone: "gold", dashed: true, label: w.entry });
    else if (typed > 0)
      handles.push({ id: "d:entry", price: typed, tone: "gold", dashed: true, label: w.entry, text: w.types[draft.type], onMove: (p) => edit({ price: priceText(p) }) });
    if (!simple && plan.liquidation !== null && plan.value > 0) handles.push({ id: "d:wipe", price: plan.liquidation, tone: "wipe", dashed: true, label: w.liquidation, text: w.liquidation });
    if (Number(draft.stop) > 0)
      handles.push({
        id: "d:stop",
        price: Number(draft.stop),
        tone: "down",
        dashed: true,
        label: w.stop,
        ...(plan.risk !== null ? atStop(-plan.risk) : { text: w.stop }),
        onMove: (p) => edit({ stop: priceText(p) }),
        onRemove: simple ? undefined : () => edit({ stop: "" }),
      });
    draft.targets.forEach((t, i) => {
      if (Number(t) > 0)
        handles.push({
          id: `d:t${i}`,
          price: Number(t),
          tone: "up",
          dashed: true,
          label: named(i + 1, draft.targets.length),
          text: wins(i + 1, draft.targets.length),
          detail: whole(((plan.atTarget[i] ?? 0) * SHARES[draft.targets.length][i]) / 100),
          onMove: (p) => setDraft((old) => ({ ...old, targets: old.targets.map((x, n) => (n === i ? priceText(p) : x)) })),
          onRemove: simple ? undefined : () => setDraft((old) => ({ ...old, targets: old.targets.filter((_, n) => n !== i) })),
        });
    });
  }
  if (shown) {
    const t = shown;
    const at = (key: string, price: string) => moving[`${t.id}:${key}`] ?? Number(price);
    const line = (key: string, save: (price: string) => (c: PaperClient) => Promise<PaperResponse>) => ({
      onMove: (p: number) => setMoving((m) => ({ ...m, [`${t.id}:${key}`]: p })),
      onDrop: (p: number) =>
        void act(`edit:${t.id}`, save(priceText(p)))
          .then((ok) => ok && onMoved?.(key === "stop" ? "stop" : key === "price" ? "order" : "target", t.id))
          .finally(() =>
            setMoving((m) => {
              const rest = { ...m };
              delete rest[`${t.id}:${key}`];
              return rest;
            }),
          ),
    });
    if (t.status === "open") {
      handles.push({ id: "entry", price: Number(t.entry), tone: "gold", label: w.yourEntry });
      if (!planning) {
        if (t.liquidation && (!simple || !t.stop)) handles.push({ id: t.stop ? "wipe" : "bare", price: Number(t.liquidation), tone: "wipe", label: w.liquidation, ...(!t.stop ? { text: w.edge.bare, detail: `${whole(Number(t.margin) - Number(t.realised))} USDT` } : { text: w.liquidation }) });
        if (t.stop) handles.push({ id: "stop", price: at("stop", t.stop), tone: "down", label: w.stop, ...atStop(ifStopped(t, String(at("stop", t.stop))) ?? 0), ...line("stop", (stop) => (c) => c.edit(t.id, { stop })) });
        const ahead = t.targets.filter((x) => x.hitAt === null);
        const gains = atTargets(t, ahead.map((x, i) => at(`t${i}`, x.price)));
        ahead.forEach((x, i) => {
          const key = `t${i}`;
          const n = t.targets.indexOf(x) + 1;
          handles.push({
            id: key,
            price: at(key, x.price),
            tone: "up",
            label: named(n, t.targets.length),
            text: wins(n, t.targets.length),
            detail: whole(gains[i]),
            ...line(key, (price) => (c) => c.edit(t.id, { targets: ahead.map((y, k) => ({ price: k === i ? price : y.price, share: y.share })) })),
          });
        });
      }
    } else if (!planning) {
      handles.push({ id: "entry", price: at("price", t.price!), tone: "gold", label: w.types[t.type], text: w.types[t.type], ...line("price", (price) => (c) => c.edit(t.id, { price })) });
      if (t.stop) handles.push({ id: "stop", price: at("stop", t.stop), tone: "down", label: w.stop, text: w.stop, ...line("stop", (stop) => (c) => c.edit(t.id, { stop })) });
      t.targets.forEach((x, i) =>
        handles.push({ id: `t${i}`, price: at(`t${i}`, x.price), tone: "up", label: named(i + 1, t.targets.length), text: named(i + 1, t.targets.length), ...line(`t${i}`, (price) => (c) => c.edit(t.id, { targets: t.targets.map((y, k) => ({ price: k === i ? price : y.price, share: y.share })) })) }),
      );
    }
  }
  return handles;
}

interface ShapeInput {
  draft: Draft;
  plan: Plan;
  shown: PaperTrade | null;
  moving: Moving;
  /** Money that makes one unit of area: 1% of the balance. */
  unit: number;
  pull?: Order["pull"];
  words: PaperWords;
}
/** The planned trade, otherwise the one that is shown, as red and green areas. What they are worth stands on their edges. */
export function shapeOnChart({ draft, plan, shown, moving, unit, pull, words: w }: ShapeInput): ChartShape | null {
  if (draft.stop !== "" || draft.targets.length > 0) {
    const shape = shapeOfPlan(draft, plan);
    if (!shape) return null;
    return {
      ...shape,
      running: false,
      unit,
      pull,
      size: put(w.block.size, { value: usdt(plan.value), risk: usdt(plan.risk ?? Number(plan.margin)) }),
    };
  }
  if (!shown || draft.type !== "market") return null;
  const at = (key: string, price: string) => moving[`${shown.id}:${key}`] ?? Number(price);
  const shape = shapeOfTrade(shown, at);
  if (!shape) return null;
  return { ...shape, running: shown.status === "open", unit };
}

/** An arrow at every fill. */
export const marksOf = (trades: PaperTrade[]): ChartMark[] =>
  trades.flatMap((t) => t.fills.map((f) => ({ at: Date.parse(f.at), price: Number(f.price), buy: (f.kind === "entry") === (t.side === "long") })));
