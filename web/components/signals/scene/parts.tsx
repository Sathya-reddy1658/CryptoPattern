"use client";

import type { FullSignal, Signal } from "@/lib/contracts";
import type { BoardWords } from "@/components/signals/board";
import { between, whereNow } from "@/lib/ui/plan";
import type { SceneWords } from "@/lib/ui/scene-words";
import { priceText, signedPercent } from "@/lib/ui/signals";
import { useSignalPrice } from "./use-price";

export interface SceneCopy {
  board: BoardWords;
  scene: SceneWords;
}

/** Long and short with what they mean, never the bare word. */
export function Side({ signal: s, copy }: { signal: Signal; copy: SceneCopy }) {
  const long = s.direction === "long";
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-semibold">
      <span>
        <span aria-hidden className={long ? "text-up" : "text-[var(--down-text)]"}>
          {long ? "▲" : "▼"}
        </span>{" "}
        {long ? copy.scene.long : copy.scene.short}
      </span>
      {s.example && <span className="tag tag-example">{copy.board.example}</span>}
    </p>
  );
}

export function Where({ signal: s, copy }: { signal: Signal; copy: SceneCopy }) {
  const price = useSignalPrice(s.locked ? null : s.symbol);
  return <>{whereNow(s, price, copy.scene)}</>;
}

/** A live price with as many decimals as the levels beside it. */
export const likeEntry = (s: Pick<FullSignal, "entry" | "stop" | "targets">, price: number) => price.toFixed(Math.max(...[s.entry, s.stop, ...s.targets].map((x) => x.split(".")[1]?.length ?? 0)));

export function PriceNow({ signal: s }: { signal: FullSignal }) {
  const price = useSignalPrice(s.symbol);
  return price === null ? null : <>{priceText(likeEntry(s, price))}</>;
}

/** The road from the stop to the next target, with the price as a small candle on it. */
export function Road({ signal: s, copy }: { signal: FullSignal; copy: SceneCopy }) {
  const price = useSignalPrice(s.symbol);
  if (price === null || s.status === "waiting") return null;
  return (
    <span aria-hidden className="sg-road">
      <span className="sg-road-line">
        <span className="sg-road-spot" style={{ transform: `translateX(${between(s, price) * 100}%)` }}>
          <i />
        </span>
      </span>
      <span className="sg-road-ends">
        <span>{copy.scene.stop}</span>
        <span>{copy.scene.target.replace("{n}", String(Math.min(3, 1 + s.events.filter((e) => e.kind === "tp1" || e.kind === "tp2").length)))}</span>
      </span>
    </span>
  );
}

export const resultText = (s: FullSignal, w: SceneWords) => (s.resultAfterFees === null ? w.noTrade : signedPercent(s.resultAfterFees));

/** The same gold cover for every locked signal. There is nothing in it that depends on the signal. */
export function Gold({ open = false }: { open?: boolean }) {
  return (
    <span aria-hidden data-open={open || undefined} className="sg-gold">
      <span className="sg-gold-seal">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4}>
          <path d="M5 10H19V21H5zM8 10V7A4 4 0 0 1 16 7V10M12 14V17" />
        </svg>
      </span>
    </span>
  );
}
