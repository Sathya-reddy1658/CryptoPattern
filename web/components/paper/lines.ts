import type { Dispatch, SetStateAction } from "react";
import type { PaperResponse, PaperTrade } from "@/lib/contracts";
import { openProfit } from "@/lib/paper/account";
import type { PaperClient } from "@/lib/paper/client";
import { priceText, SHARES, type Draft, type Plan } from "@/lib/paper/plan";
import type { Handle } from "./chart";
import type { ChartMark } from "./draw";
import { share, showPrice, signed, usdt } from "./format";
import type { PaperHost } from "./host";
import { put, type PaperWords } from "./words";

/** Lines of a running trade, while they are dragged and until the change is saved. */
export type Moving = Record<string, number>;

interface Input {
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  plan: Plan;
  /** The running trade or waiting order that is on the chart. */
  shown: PaperTrade | null;
  market: number | null;
  moving: Moving;
  setMoving: Dispatch<SetStateAction<Moving>>;
  act: PaperHost["act"];
  words: PaperWords;
}

/** Every line on the chart: the trade being planned, and the one that runs. */
export function linesOf({ draft, setDraft, plan, shown, market, moving, setMoving, act, words: w }: Input): Handle[] {
  const edit = (next: Partial<Draft>) => setDraft((old) => ({ ...old, ...next }));
  const handles: Handle[] = [];
  const planning = draft.stop !== "" || draft.targets.length > 0 || draft.type !== "market";
  if (planning && plan.entry !== null) {
    const typed = Number(draft.price);
    if (draft.type === "market") handles.push({ id: "d:entry", price: plan.entry, tone: "gold", dashed: true, label: w.entry, detail: `${usdt(plan.value)} USDT` });
    else if (typed > 0)
      handles.push({ id: "d:entry", price: typed, tone: "gold", dashed: true, label: w.entry, detail: `${usdt(plan.value)} USDT`, onMove: (p) => edit({ price: priceText(p) }) });
    if (plan.liquidation !== null && plan.value > 0) handles.push({ id: "d:wipe", price: plan.liquidation, tone: "wipe", dashed: true, label: w.liquidation, detail: showPrice(plan.liquidation) });
    if (Number(draft.stop) > 0)
      handles.push({
        id: "d:stop",
        price: Number(draft.stop),
        tone: "down",
        dashed: true,
        label: w.stop,
        detail: plan.risk === null ? undefined : `${signed(-plan.risk)} (${share(-(plan.riskShare ?? 0), 1)})`,
        onMove: (p) => edit({ stop: priceText(p) }),
        onRemove: () => edit({ stop: "" }),
      });
    draft.targets.forEach((t, i) => {
      if (Number(t) > 0)
        handles.push({
          id: `d:t${i}`,
          price: Number(t),
          tone: "up",
          dashed: true,
          label: put(w.targetShort, { n: i + 1 }),
          detail: `${signed(((plan.atTarget[i] ?? 0) * SHARES[draft.targets.length][i]) / 100)}`,
          onMove: (p) => setDraft((old) => ({ ...old, targets: old.targets.map((x, n) => (n === i ? priceText(p) : x)) })),
          onRemove: () => setDraft((old) => ({ ...old, targets: old.targets.filter((_, n) => n !== i) })),
        });
    });
  }
  if (shown) {
    const t = shown;
    const at = (key: string, price: string) => moving[`${t.id}:${key}`] ?? Number(price);
    const gainAt = (price: number, part = 1) => signed(openProfit(t, price) * part);
    const line = (key: string, save: (price: string) => (c: PaperClient) => Promise<PaperResponse>) => ({
      onMove: (p: number) => setMoving((m) => ({ ...m, [`${t.id}:${key}`]: p })),
      onDrop: (p: number) =>
        void act(`edit:${t.id}`, save(priceText(p))).finally(() =>
          setMoving((m) => {
            const rest = { ...m };
            delete rest[`${t.id}:${key}`];
            return rest;
          }),
        ),
    });
    if (t.status === "open") {
      handles.push({ id: "entry", price: Number(t.entry), tone: "gold", label: w.yourEntry, detail: market === null ? undefined : gainAt(market) });
      if (!planning) {
        if (t.liquidation) handles.push({ id: "wipe", price: Number(t.liquidation), tone: "wipe", label: w.liquidation, detail: showPrice(Number(t.liquidation)) });
        if (t.stop) handles.push({ id: "stop", price: at("stop", t.stop), tone: "down", label: w.stop, detail: gainAt(at("stop", t.stop)), ...line("stop", (stop) => (c) => c.edit(t.id, { stop })) });
        const ahead = t.targets.filter((x) => x.hitAt === null);
        const total = ahead.reduce((s, x) => s + x.share, 0);
        ahead.forEach((x, i) => {
          const key = `t${i}`;
          const n = t.targets.indexOf(x) + 1;
          handles.push({
            id: key,
            price: at(key, x.price),
            tone: "up",
            label: put(w.targetShort, { n }),
            detail: gainAt(at(key, x.price), x.share / total),
            ...line(key, (price) => (c) => c.edit(t.id, { targets: ahead.map((y, k) => ({ price: k === i ? price : y.price, share: y.share })) })),
          });
        });
      }
    } else if (!planning) {
      handles.push({ id: "entry", price: at("price", t.price!), tone: "gold", label: w.types[t.type], detail: `${usdt(Number(t.margin) * t.leverage)} USDT`, ...line("price", (price) => (c) => c.edit(t.id, { price })) });
      if (t.stop) handles.push({ id: "stop", price: at("stop", t.stop), tone: "down", label: w.stop, ...line("stop", (stop) => (c) => c.edit(t.id, { stop })) });
      t.targets.forEach((x, i) =>
        handles.push({ id: `t${i}`, price: at(`t${i}`, x.price), tone: "up", label: put(w.targetShort, { n: i + 1 }), ...line(`t${i}`, (price) => (c) => c.edit(t.id, { targets: t.targets.map((y, k) => ({ price: k === i ? price : y.price, share: y.share })) })) }),
      );
    }
  }
  return handles;
}

/** An arrow at every fill. */
export const marksOf = (trades: PaperTrade[]): ChartMark[] =>
  trades.flatMap((t) => t.fills.map((f) => ({ at: Date.parse(f.at), price: Number(f.price), buy: (f.kind === "entry") === (t.side === "long") })));
