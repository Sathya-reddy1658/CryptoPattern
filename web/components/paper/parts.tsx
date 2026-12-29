"use client";

import Link from "next/link";
import { useId, useRef, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, type ToggleEvent } from "react";
import type { LiveInterval } from "@/lib/contracts";
import { MAKER_FEE, SLIPPAGE, START_BALANCE, TAKER_FEE } from "@/lib/paper/rules";
import { href } from "@/lib/ui/i18n";
import type { ChartControls } from "./chart";
import type { Studies } from "./draw";
import { usdt } from "./format";
import { LAYOUT, layout, LIMITS, prefs, type Panel } from "./prefs";
import { put, type PaperWords } from "./words";

/* Small parts that live paper trading and Market replay share. */

const ICONS = {
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  latest: "M4 12h11M11 7l5 5-5 5M20 5v14",
  studies: "M3 17l5-6 4 3 8-9M3 21h18",
  menu: "M4 7h16M4 12h16M4 17h16",
  down: "M6 9l6 6 6-6",
  up: "M6 15l6-6 6 6",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  close: "M6 6l12 12M18 6L6 18",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  step: "M6 5l9 7-9 7zM19 5v14",
  keyboard: "M3 6h18v12H3zM7 10h.01M12 10h.01M17 10h.01M8 14h8",
} as const;
export type IconName = keyof typeof ICONS;
export const Icon = ({ name, className = "size-5" }: { name: IconName; className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="square">
    <path d={ICONS[name]} />
  </svg>
);

/* ---------- Things that open ---------- */

/** Beside its button, inside the window. Runs after the browser has opened it, so its size is known. */
function settle(button: HTMLElement, box: HTMLElement) {
  const b = button.getBoundingClientRect();
  const [w, h] = [box.offsetWidth, box.offsetHeight];
  const left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 < innerWidth / 2 ? b.left : b.right - w));
  const below = b.bottom + 6 + h < innerHeight - 8;
  box.style.left = `${left}px`;
  box.style.top = `${below ? b.bottom + 6 : Math.max(8, b.top - h - 6)}px`;
  box.dataset.placed = "";
}

/** A button with a small panel. The browser closes it on Escape, on a tap elsewhere, and keeps it above everything. */
export function Pop({ label, className, button, children, keep = false }: { label?: string; className: string; button: ReactNode; children: ReactNode; keep?: boolean }) {
  const id = useId();
  const opener = useRef<HTMLButtonElement>(null);
  const toggled = (e: ToggleEvent<HTMLDivElement>) => {
    if (e.newState === "open") settle(opener.current!, e.currentTarget);
    else delete e.currentTarget.dataset.placed;
  };
  return (
    <>
      <button ref={opener} type="button" popoverTarget={id} aria-label={label} title={label} className={className}>
        {button}
      </button>
      <div
        id={id}
        popover="auto"
        className="paper-pop"
        onToggle={toggled}
        onClick={(e) => !keep && (e.target as Element).closest("a, button") && e.currentTarget.hidePopover()}
      >
        {children}
      </div>
    </>
  );
}

/** A word with a question mark: one plain explanation where it is needed, and the way to the lesson. */
export function Term({ id, words: w, children }: { id: string; words: PaperWords; children?: ReactNode }) {
  const [title, text, to] = w.terms[id];
  return (
    <span className="inline-flex items-center gap-1">
      {children}
      <Pop label={put(w.explain, { what: title })} className="paper-help" button={<i aria-hidden>?</i>}>
        <div className="max-w-72 px-4 py-3">
          <b>{title}</b>
          <p className="mt-1">{text}</p>
          {to && (
            <Link href={href(w.locale, to)} className="link mt-1 inline-flex min-h-11 items-center">
              {w.learn}
            </Link>
          )}
        </div>
      </Pop>
    </span>
  );
}

/* ---------- Account ---------- */

export function Figure({ name, term, words: w, children }: { name: string; term?: string; words: PaperWords; children: ReactNode }) {
  return (
    <div className="paper-figure">
      <dt>{term ? <Term id={term} words={w}>{name}</Term> : name}</dt>
      <dd className="num">
        {children} <small>USDT</small>
      </dd>
    </div>
  );
}

/** The one figure at rest. That it is not real money stands with it, always. */
export const Purse = ({ balance, live, words: w }: { balance: string | null; live?: React.ReactNode; words: PaperWords }) => (
  <p className="paper-purse">
    <Virtual words={w} />
    <b className="num">{live ?? (balance === null ? "…" : usdt(balance))}</b>
  </p>
);

export const Virtual = ({ words: w }: { words: PaperWords }) => (
  <span className="paper-virtual" title={w.virtualLong}>
    {w.virtual}
  </span>
);

/* ---------- Chart tools ---------- */

interface ToolProps<T extends LiveInterval> {
  times: readonly T[];
  chart: RefObject<ChartControls | null>;
  interval: T;
  studies: Studies;
  onInterval: (i: T) => void;
  onStudy: (key: keyof Studies) => void;
  words: PaperWords;
  /** Where the prices come from. */
  source?: string;
}
/** Everything about the chart behind one button that says the candle size. */
export function ChartMenu<T extends LiveInterval>({ times, chart, interval, studies, onInterval, onStudy, source, words: w }: ToolProps<T>) {
  const tools = [
    ["minus", w.zoomOut, () => chart.current?.zoom(1.35)],
    ["plus", w.zoomIn, () => chart.current?.zoom(0.74)],
    ["latest", w.latest, () => chart.current?.latest()],
  ] as const;
  return (
    <Pop keep label={`${interval}: ${w.chartMenu}`} className="paper-tool" button={<><span className="num">{interval}</span><Icon name="down" className="ml-1 size-4" /></>}>
      <div role="group" aria-label={w.tools} className="paper-chartmenu">
        <div role="group" aria-label={w.times} className="flex flex-wrap">
          {times.map((t) => (
            <button key={t} type="button" aria-pressed={t === interval} onClick={(e) => (onInterval(t), e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover())} className="paper-tool num">
              {t}
            </button>
          ))}
        </div>
        <div role="group" aria-label={w.zoom} className="flex">
          {tools.map(([icon, name, go]) => (
            <button key={icon} type="button" aria-label={name} title={name} className="paper-tool" onClick={go}>
              <Icon name={icon} />
            </button>
          ))}
        </div>
        <div role="group" aria-label={w.studies}>
          {(Object.keys(w.study) as (keyof Studies)[]).map((key) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 px-3 hover:bg-white/5">
              <input type="checkbox" checked={studies[key]} onChange={() => onStudy(key)} className="size-5 accent-[var(--gold)]" />
              {w.study[key]}
            </label>
          ))}
        </div>
        <details className="paper-only-wide px-3">
          <summary className="flex min-h-11 items-center font-semibold">{w.keys.title}</summary>
          <KeyList words={w} />
        </details>
        {source && <p className="px-3 pt-1 text-sm text-muted">{source}</p>}
      </div>
    </Pop>
  );
}

export function KeyList({ words: w }: { words: PaperWords }) {
  const view = prefs.use();
  return (
    <div className="grid gap-3 pb-2">
      <dl className="paper-keys">
        {w.keys.list.map(([key, what]) => (
          <div key={key}>
            <dt>
              <kbd>{key}</kbd>
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={view.keys !== false} onChange={() => prefs.set({ ...view, keys: view.keys === false })} className="size-5 accent-[var(--gold)]" />
        {w.keys.on}
      </label>
    </div>
  );
}

/* ---------- Panels ---------- */

/** The edge between two panels. Drag it, or use the arrow keys. A double click brings the first size back. */
export function Splitter({ panel, grid, label }: { panel: Panel; grid: RefObject<HTMLElement | null>; label: string }) {
  const size = layout.use()[panel];
  const [min, max] = LIMITS[panel];
  const from = useRef<{ at: number; size: number; now: number } | null>(null);
  const upright = panel !== "desk";
  // Only the coin list grows when its edge moves right.
  const sign = panel === "coins" ? 1 : -1;
  const fit = (n: number) => Math.round(Math.min(max, Math.max(min, n)));
  const save = (n: number) => layout.set({ ...layout.get(), [panel]: fit(n) });
  const at = (e: PointerEvent) => (upright ? e.clientX : e.clientY);
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowLeft: upright ? -16 : 0, ArrowRight: upright ? 16 : 0, ArrowUp: upright ? 0 : -16, ArrowDown: upright ? 0 : 16 }[e.key];
    if (!step) return;
    e.preventDefault();
    save(size + step * sign);
  };
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={upright ? "vertical" : "horizontal"}
      aria-valuenow={size}
      aria-valuemin={min}
      aria-valuemax={max}
      data-panel={panel}
      className="paper-split"
      onKeyDown={keys}
      onDoubleClick={() => save(LAYOUT[panel])}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        // What stands on the screen, which can be less than what was saved in a larger window.
        const real = e.currentTarget.parentElement!.getBoundingClientRect();
        const now = upright ? real.width : real.height;
        from.current = { at: at(e), size: now, now };
      }}
      onPointerMove={(e) => {
        if (!from.current) return;
        from.current.now = fit(from.current.size + (at(e) - from.current.at) * sign);
        // Straight to the page, so React has nothing to do while it moves.
        grid.current?.style.setProperty(`--${panel}`, `${from.current.now}px`);
      }}
      onPointerUp={() => {
        if (from.current) save(from.current.now);
        from.current = null;
      }}
      onPointerCancel={() => (from.current = null)}
    />
  );
}

export function SheetTop({ title, note, onClose, words: w }: { title: ReactNode; note?: string; onClose: () => void; words: PaperWords }) {
  return (
    <div className="paper-sheet-top">
      <b>{title}</b>
      {note && <span className="text-sm text-muted">{note}</span>}
      <button type="button" aria-label={w.close} className="paper-tool ml-auto" onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}

export function Rules({ words: w }: { words: PaperWords }) {
  const part = (v: string) => `${Number((Number(v) * 100).toFixed(3))}%`;
  const values = { start: usdt(START_BALANCE), taker: part(TAKER_FEE), maker: part(MAKER_FEE), slip: part(SLIPPAGE) };
  return (
    <details id="paper-rules" className="paper-rules">
      <summary className="display min-h-14 py-3 text-2xl">{w.how}</summary>
      <ul className="grid max-w-[70ch] gap-3 pb-6">
        {w.howList.map((line) => (
          <li key={line}>{put(line, values)}</li>
        ))}
      </ul>
    </details>
  );
}
