"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { NumberField } from "@/components/tools/field";
import type { JournalMistake, JournalTrade, JournalTradeInput } from "@/lib/contracts";
import { ApiFailure, saveTrade } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import { readNumber } from "@/lib/ui/money";
import { syncState } from "@/lib/ui/store";
import { signed, toneOf, type Words } from "./words";

const localTime = (iso: string | null | undefined) => {
  const d = iso ? new Date(iso) : new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
/** What this person writes most, then what most people need. */
function common(used: (string | null)[], plain: string[]): string[] {
  const seen = new Map<string, { name: string; n: number }>();
  for (const name of used) if (name) seen.set(name.toLowerCase(), { name: seen.get(name.toLowerCase())?.name ?? name, n: (seen.get(name.toLowerCase())?.n ?? 0) + 1 });
  const mine = [...seen.values()].sort((a, b) => b.n - a.n).map((x) => x.name);
  return [...mine, ...plain.filter((p) => !seen.has(p.toLowerCase()))].slice(0, 4);
}

interface Props {
  id: string;
  trade?: JournalTrade;
  past: JournalTrade[];
  t: Words;
  onGhost: (result: number | null) => void;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

/** One trade in a few taps: which coin, which way, in, out. The rest can wait. */
export function Ticket({ id, trade, past, t, onGhost, onClose, onSaved }: Props) {
  const [market, setMarket] = useState(trade?.market ?? past[0]?.market ?? "BTC/USDT");
  const [direction, setDirection] = useState(trade?.direction ?? "long");
  const [openedAt, setOpenedAt] = useState(() => localTime(trade?.openedAt));
  const [isOpen, setIsOpen] = useState(trade ? trade.closedAt === null : false);
  const [closedAt, setClosedAt] = useState(() => localTime(trade?.closedAt));
  const [n, setN] = useState({ entry: trade?.entry ?? "", exit: trade?.exit ?? "", stop: trade?.stop ?? "", amount: trade?.amount?.toLocaleString("en-IN") ?? "", fees: trade?.fees?.toString() ?? "" });
  const [setup, setSetup] = useState(trade?.setup ?? "");
  const [mistakes, setMistakes] = useState<JournalMistake[]>(trade?.mistakes ?? []);
  const [note, setNote] = useState(trade?.note ?? "");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLHeadingElement>(null);
  const field = (key: keyof typeof n, label: string, prefix?: string, hint?: string) => <NumberField label={label} prefix={prefix} hint={hint} value={n[key]} onChange={(v) => setN({ ...n, [key]: v })} invalid={t.bad} />;

  const from = readNumber(n.entry);
  const to = readNumber(n.exit);
  const now = !isOpen && from > 0 && to > 0 ? (to / from - 1) * (direction === "long" ? 1 : -1) : null;
  useEffect(() => onGhost(trade ? null : now), [now, trade, onGhost]);
  useEffect(() => () => onGhost(null), [onGhost]);
  useEffect(() => top.current?.focus(), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const price = (v: string) => (v.trim() && readNumber(v) > 0 ? v.replace(/[,\s]/g, "") : null);
    const money = (v: string) => (v.trim() && readNumber(v) >= 0 ? readNumber(v) : null);
    const entry = price(n.entry);
    const exit = isOpen ? null : price(n.exit);
    if (!market.trim() || !openedAt || !entry || (!isOpen && (!exit || !closedAt))) return setProblem(t.need);
    const amount = money(n.amount) || null;
    const body: JournalTradeInput = {
      market: market.trim().toUpperCase(),
      direction,
      openedAt: new Date(openedAt).toISOString(),
      closedAt: isOpen ? null : new Date(closedAt).toISOString(),
      entry,
      exit,
      stop: price(n.stop),
      amount,
      fees: amount === null ? null : money(n.fees),
      setup: setup.trim() || null,
      mistakes,
      note: note.trim() || null,
      signalId: trade?.signalId ?? null,
      ...(trade?.paper && { paper: true }),
    };
    setBusy(true);
    setProblem("");
    syncState.set("saving");
    try {
      await saveTrade(id, body);
      syncState.set("saved");
      await onSaved();
    } catch (error) {
      syncState.set("failed");
      const code = error instanceof ApiFailure ? error.code : "";
      setProblem(code === "LIMIT_REACHED" ? t.limit : code === "INVALID_REQUEST" ? t.need : t.notSaved);
      setBusy(false);
    }
  };
  const chips = (label: string, list: string[], value: string, set: (v: string) => void) => (
    <div role="group" aria-label={label} className="mt-2 flex flex-wrap gap-2">
      {list.map((x) => (
        <button key={x} type="button" className="chip !px-3" aria-pressed={value.toLowerCase() === x.toLowerCase()} onClick={() => set(value.toLowerCase() === x.toLowerCase() && label === t.setup ? "" : x)}>
          {x}
        </button>
      ))}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="ticket">
      <h2 ref={top} tabIndex={-1} className="part-title outline-none">
        {trade ? t.edit : t.add}
      </h2>
      <div className="mt-5 grid gap-5">
        <div>
          <label className="font-semibold">
            {t.market}
            <input className="field mt-1.5" maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={market} onChange={(e) => setMarket(e.target.value)} />
          </label>
          {chips(t.market, common(past.map((x) => x.market), ["BTC/USDT", "ETH/USDT", "SOL/USDT"]).slice(0, 3), market, setMarket)}
        </div>
        <fieldset>
          <legend className="font-semibold">{t.side}</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {(["long", "short"] as const).map((d) => (
              <button key={d} type="button" className={`way way-${d}`} aria-pressed={direction === d} onClick={() => setDirection(d)}>
                <span aria-hidden>{d === "long" ? "▲" : "▼"}</span> {t[d]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          {field("entry", t.entry)}
          {isOpen ? <p className="self-end pb-3 font-semibold text-gold">{t.stillOpen}</p> : field("exit", t.exit)}
        </div>
        <p className="num -mt-1 min-h-14 border-l-4 border-gold pl-3" aria-live="polite">
          {now === null ? (
            <span className="text-muted">{t.nowEmpty}</span>
          ) : (
            <>
              {fill(t.now, { v: "@" }).split("@")[0]}
              <strong className={`display text-2xl ${toneOf(now)}`}>{signed(now)}</strong>
              {fill(t.now, { v: "@" }).split("@")[1]}
            </>
          )}
        </p>
        <label className="-mt-2 flex min-h-11 items-center gap-3 font-semibold">
          <input type="checkbox" className="size-6 accent-gold" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} />
          {t.stillOpen}
        </label>
        <fieldset>
          <legend className="font-semibold">{t.mistakes}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(t.m) as JournalMistake[]).map((m) => (
              <button key={m} type="button" className="chip !px-3" aria-pressed={mistakes.includes(m)} onClick={() => setMistakes(mistakes.includes(m) ? mistakes.filter((x) => x !== m) : [...mistakes, m])}>
                {t.m[m]}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="font-semibold">
            {t.setup}
            <input className="field mt-1.5" maxLength={60} autoComplete="off" placeholder={t.setupHint} value={setup} onChange={(e) => setSetup(e.target.value)} />
          </label>
          {chips(t.setup, common(past.map((x) => x.setup), ["Bull flag", "Retest", "Breakout"]).slice(0, 3), setup, setSetup)}
        </div>
        {field("stop", t.stop, undefined, t.noStopHint)}
        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="min-w-0 font-semibold">
              {t.opened}
              <input type="datetime-local" className="field mt-1.5" value={openedAt} onChange={(e) => setOpenedAt(e.target.value)} />
            </label>
            {!isOpen && (
              <label className="min-w-0 font-semibold">
                {t.closed}
                <input type="datetime-local" className="field mt-1.5" value={closedAt} onChange={(e) => setClosedAt(e.target.value)} />
              </label>
            )}
          </div>
          <p className="mt-1.5 text-base text-muted">{t.timeText}</p>
        </div>
        <details open={Boolean(trade?.amount || trade?.note)}>
          <summary className="link inline-flex min-h-11 items-center">{t.extra}</summary>
          <div className="mt-3 grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              {field("amount", t.amount, "₹")}
              {field("fees", t.fees, "₹")}
            </div>
            <label className="block font-semibold">
              {t.note}
              <textarea rows={2} maxLength={1000} className="field mt-1.5" value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
          </div>
        </details>
      </div>
      <p role="alert" className="mt-3 font-semibold text-gold">
        {problem}
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="btn btn-solid flex-1 whitespace-nowrap">
          {t.save}
        </button>
        <button type="button" className="btn btn-line" onClick={onClose}>
          {t.cancel}
        </button>
      </div>
    </form>
  );
}
