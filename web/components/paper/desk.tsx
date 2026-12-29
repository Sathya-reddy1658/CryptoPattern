"use client";

import Link from "next/link";
import { useState, type PointerEvent } from "react";
import type { Locale, PaperAccount, PaperTrade } from "@/lib/contracts";
import { openProfit } from "@/lib/paper/account";
import { START_BALANCE } from "@/lib/paper/rules";
import { pastTrades, toJournal, type PaperState } from "@/lib/paper/session";
import { href } from "@/lib/ui/i18n";
import { coinOf, share, showPrice, signed, toneOf, usdt, when } from "./format";
import { useCoinPrice, useIsCurrent, usePaperHost } from "./host";
import { put, type PaperWords } from "./words";

export type DeskTab = "open" | "waiting" | "past" | "record";
interface Props {
  state: PaperState;
  account: PaperAccount;
  tab: DeskTab;
  onTab: (tab: DeskTab) => void;
  onShow: (t: PaperTrade) => void;
  locale: Locale;
  words: PaperWords;
}
const TABS: DeskTab[] = ["open", "waiting", "past", "record"];

function SideTag({ t, words: w }: { t: PaperTrade; words: PaperWords }) {
  return (
    <span className={`tag ${t.side === "long" ? "tag-up" : "tag-down"}`}>
      {t.side === "long" ? `▲ ${w.long}` : `▼ ${w.short}`} {t.leverage}x
    </span>
  );
}

/** Open result of every running trade together. */
export function OpenResult({ trades }: { trades: PaperTrade[] }) {
  const symbols = [...new Set(trades.map((t) => t.symbol))];
  return symbols.length === 0 ? <>0.00</> : <Total key={symbols.join()} symbols={symbols} trades={trades} />;
}
/** Hooks cannot sit in a loop, so each coin reports to the next. */
function Total({ symbols, trades, sum = 0, known = true }: { symbols: string[]; trades: PaperTrade[]; sum?: number; known?: boolean }) {
  const [symbol, ...rest] = symbols;
  const price = useCoinPrice(symbol);
  const next = sum + (price !== null ? trades.filter((t) => t.symbol === symbol).reduce((s, t) => s + openProfit(t, price), 0) : 0);
  const all = known && price !== null;
  if (rest.length > 0) return <Total symbols={rest} trades={trades} sum={next} known={all} />;
  return all ? <span className={toneOf(next)}>{signed(next)}</span> : <>…</>;
}

function OpenTrade({ t, state, onShow, words: w }: { t: PaperTrade; state: PaperState; onShow: (t: PaperTrade) => void; words: PaperWords }) {
  const price = useCoinPrice(t.symbol, true);
  const current = useIsCurrent();
  const { act } = usePaperHost();
  const profit = price === null ? null : openProfit(t, price);
  const sign = t.side === "long" ? 1 : -1;
  const entry = Number(t.entry);
  const next = t.targets.find((x) => x.hitAt === null);
  const floor = t.stop ?? t.liquidation;
  // From the stop on the left to the next target on the right.
  const [left, right] = [floor ? Number(floor) : entry * (1 - sign * 0.05), next ? Number(next.price) : entry * (1 + sign * 0.05)];
  const place = (p: number) => Math.min(100, Math.max(0, ((p - left) / (right - left)) * 100));
  const busy = state.busy !== null;
  const atEntry = t.stop !== null && (Number(t.stop) - entry) * sign >= 0;
  return (
    <li className="paper-trade">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <b className="text-2xl leading-none">{coinOf(t.symbol)}</b>
        <SideTag t={t} words={w} />
        {t.imported && <span className="tag tag-plain">{w.brought}</span>}
        <span className={`num ml-auto text-right text-2xl font-extrabold leading-none ${current ? toneOf(profit ?? 0) : "text-muted"}`}>
          {profit === null ? "…" : signed(profit)}
          <span className="ml-2 text-base">{profit === null ? "" : share(profit / Number(t.margin), 1)}</span>
        </span>
      </div>
      <div aria-hidden className="paper-track" style={{ "--entry": `${place(entry)}%`, "--now": `${place(price ?? entry)}%` } as React.CSSProperties} data-win={(profit ?? 0) >= 0}>
        <i />
        <i />
      </div>
      <dl className="paper-facts num">
        <Fact name={w.entry} value={showPrice(entry)} />
        <Fact name={w.now} value={price === null ? "…" : showPrice(price)} />
        <Fact name={w.stop} value={t.stop ? showPrice(Number(t.stop)) : w.none} tone={t.stop ? "text-down-soft" : "text-gold"} />
        <Fact name={next ? put(w.target, { n: t.targets.indexOf(next) + 1 }) : w.target.replace(" {n}", "")} value={next ? showPrice(Number(next.price)) : w.none} tone={next ? "text-up" : ""} />
        <Fact name={w.liquidation} value={t.liquidation ? showPrice(Number(t.liquidation)) : w.none} />
        <Fact name={w.size} value={`${usdt(Number(t.remaining) * entry)} USDT`} />
      </dl>
      {state.checking.includes(t.id) && (
        <p role="status" className="font-semibold text-gold">
          {w.checking}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {[25, 50].map((n) => (
          <button key={n} type="button" disabled={busy} className="chip" onClick={() => void act(`close:${t.id}`, (c) => c.close(t.id, n, crypto.randomUUID()))}>
            {put(w.closePart, { n })}
          </button>
        ))}
        <button type="button" disabled={busy} className="chip paper-end" onClick={() => void act(`close:${t.id}`, (c) => c.close(t.id, 100, crypto.randomUUID()))}>
          {state.busy === `close:${t.id}` ? w.sending : w.closeTrade}
        </button>
        {profit !== null && profit > 0 && !atEntry && (
          <button type="button" disabled={busy} className="chip" onClick={() => void act(`edit:${t.id}`, (c) => c.edit(t.id, { stop: t.entry }))}>
            {w.toEntry}
          </button>
        )}
        <button type="button" className="chip" onClick={() => onShow(t)}>
          {w.show}
        </button>
      </div>
    </li>
  );
}

function Fact({ name, value, tone = "" }: { name: string; value: string; tone?: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd className={tone}>{value}</dd>
    </div>
  );
}

function Waiting({ t, state, onShow, words: w }: { t: PaperTrade; state: PaperState; onShow: (t: PaperTrade) => void; words: PaperWords }) {
  const price = useCoinPrice(t.symbol);
  const { act } = usePaperHost();
  return (
    <li className="paper-trade">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <b className="text-2xl leading-none">{coinOf(t.symbol)}</b>
        <SideTag t={t} words={w} />
        <span className="tag tag-plain">{w.types[t.type]}</span>
        <span className="num ml-auto text-xl font-bold">
          {showPrice(Number(t.price))}
          {price !== null && <span className="ml-2 text-base text-muted">{share(Number(t.price) / price - 1, 2)}</span>}
        </span>
      </div>
      <dl className="paper-facts num">
        <Fact name={w.now} value={price === null ? "…" : showPrice(price)} />
        <Fact name={w.stop} value={t.stop ? showPrice(Number(t.stop)) : w.none} tone="text-down-soft" />
        <Fact name={w.setAside} value={`${usdt(t.margin)} USDT`} />
      </dl>
      {state.checking.includes(t.id) && (
        <p role="status" className="font-semibold text-gold">
          {w.checking}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={state.busy !== null} className="chip paper-end" onClick={() => void act(`cancel:${t.id}`, (c) => c.cancel(t.id))}>
          {w.cancel}
        </button>
        <button type="button" className="chip" onClick={() => onShow(t)}>
          {w.show}
        </button>
      </div>
    </li>
  );
}

function Past({ t, state, locale, words: w }: { t: PaperTrade; state: PaperState; locale: Locale; words: PaperWords }) {
  const { replay } = usePaperHost();
  const done = t.status === "closed";
  const saved = state.data?.inJournal.includes(t.id);
  const last = t.fills.at(-1);
  return (
    <li className="paper-trade">
      <details>
        <summary className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1">
          <b className="text-xl leading-none">{coinOf(t.symbol)}</b>
          <SideTag t={t} words={w} />
          <span className="text-muted">{done && last ? put(w.fills[last.kind], { n: last.target ?? "" }) : w.cancelled}</span>
          <span className="num ml-auto flex items-baseline gap-3">
            <span className="text-muted">{when(t.closedAt!)}</span>
            {done && <b className={`text-xl ${toneOf(Number(t.realised))}`}>{signed(t.realised)}</b>}
          </span>
        </summary>
        {t.fills.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="num w-full text-left">
              <tbody>
                {t.fills.map((f) => (
                  <tr key={f.number} className="border-t border-rule">
                    <td className="py-2 pr-3 font-semibold">
                      {put(w.fills[f.kind], { n: f.target ?? "" })}
                      {f.unclear && <span className="block text-sm font-normal text-gold">{w.unclear}</span>}
                    </td>
                    <td className="pr-3">{showPrice(Number(f.price))}</td>
                    <td className="pr-3 max-sm:hidden">{usdt(Number(f.qty) * Number(f.price))} USDT</td>
                    <td className="pr-3 text-muted">{put(w.fillFee, { n: usdt(f.fee) })}</td>
                    <td className={`text-right font-semibold ${toneOf(Number(f.pnl))}`}>{f.kind === "entry" ? "" : signed(Number(f.pnl) - Number(f.fee))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
      {done && !replay && (
        <div>
          {state.guest ? (
            <Link href={href(locale, "/sign-in")} className="link inline-flex min-h-11 items-center">
              {w.journalSignIn}
            </Link>
          ) : (
            <button type="button" disabled={saved || state.busy !== null} onClick={() => void toJournal(t, locale)} className="chip">
              {saved ? `✓ ${w.inJournal}` : state.busy === `journal:${t.id}` ? w.sending : w.journal}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function History({ state, account, locale, words: w }: Pick<Props, "state" | "account" | "locale" | "words">) {
  const { replay } = usePaperHost();
  const [older, setOlder] = useState<{ trades: PaperTrade[]; cursor: string | null; busy: boolean; done: boolean }>({ trades: [], cursor: null, busy: false, done: false });
  const known = new Set(account.recent.map((t) => t.id));
  const more = async () => {
    setOlder({ ...older, busy: true });
    try {
      let page = await pastTrades(older.cursor);
      // The first page is what is shown already.
      if (older.cursor === null && page.nextCursor) {
        const next = await pastTrades(page.nextCursor);
        page = { trades: [...page.trades, ...next.trades], nextCursor: next.nextCursor };
      }
      setOlder({ trades: [...older.trades, ...page.trades], cursor: page.nextCursor, busy: false, done: page.nextCursor === null });
    } catch {
      setOlder({ ...older, busy: false });
    }
  };
  return (
    <>
      <ul className="grid grid-cols-1 gap-3">
        {[...account.recent, ...older.trades.filter((t) => !known.has(t.id))].map((t) => (
          <Past key={t.id} t={t} state={state} locale={locale} words={w} />
        ))}
      </ul>
      {!replay && account.recent.length >= 50 && !older.done && (
        <button type="button" disabled={older.busy} onClick={() => void more()} className="btn btn-line mt-4">
          {older.busy ? w.sending : w.more}
        </button>
      )}
    </>
  );
}

/** Balance after every fill. Slide a finger or the mouse over it to read any point. */
function Curve({ account, words: w }: { account: PaperAccount; words: PaperWords }) {
  const [at, setAt] = useState<number | null>(null);
  const points = account.curve;
  const values = points.map((p) => Number(p.balance));
  const start = Number(account.startBalance);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const room = Math.max(high - low, start * 0.002);
  const y = (v: number) => 92 - ((v - low + room * 0.05) / (room * 1.1)) * 84;
  const x = (i: number) => (points.length === 1 ? 0 : (i / (points.length - 1)) * 100);
  const line = values.map((v, i) => (i ? `H${x(i)}V${y(v)}` : `M0 ${y(v)}`)).join("");
  const shown = at ?? points.length - 1;
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setAt(Math.round(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * (points.length - 1)));
  };
  const won = values[shown] >= start;
  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <b>{w.curve}</b>
        <span className="num text-xl font-bold">
          {usdt(values[shown])} USDT <span className="text-base font-semibold text-muted">{when(points[shown].at)}</span>
        </span>
      </figcaption>
      <div role="img" aria-label={put(w.curveLabel, { from: usdt(start), to: usdt(values[values.length - 1]) })} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} className="relative mt-3 h-56 touch-pan-y">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
          <path d={`M0 ${y(start)}H100`} stroke="var(--muted)" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" opacity={0.6} />
          <path d={`${line}V100H0Z`} fill={won ? "var(--up)" : "var(--down)"} opacity={0.1} />
          <path d={line} fill="none" stroke={won ? "var(--up)" : "var(--down)"} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
        </svg>
        <span aria-hidden className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg" style={{ left: `${x(shown)}%`, top: `${y(values[shown])}%` }} />
      </div>
    </figure>
  );
}

function Record({ state, account, words: w }: Pick<Props, "state" | "account" | "words">) {
  const { reset } = usePaperHost();
  const [sure, setSure] = useState(false);
  const s = account.stats;
  const r = s.averageR;
  const rows: [string, string, string?][] = [
    [w.stats.result, `${signed(s.totalResult)} USDT`, toneOf(Number(s.totalResult))],
    [w.stats.trades, String(s.closed)],
    [w.stats.wins, s.closed ? `${s.wins} (${Math.round((s.wins / s.closed) * 100)}%)` : "0"],
    [w.stats.averageWin, s.averageWin ? signed(s.averageWin) : w.none, s.averageWin ? "text-up" : ""],
    [w.stats.averageLoss, s.averageLoss ? signed(s.averageLoss) : w.none, s.averageLoss ? "text-down-soft" : ""],
    [w.stats.r, r === null ? w.none : signed(r), toneOf(r ?? 0)],
    [w.stats.fall, share(-s.largestFall, 1)],
    [w.stats.fees, `${usdt(s.totalFees)} USDT`],
    [w.stats.liquidations, String(s.liquidations)],
  ];
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.3fr_1fr]">
      <Curve account={account} words={w} />
      <div>
        <dl className="paper-sum num">
          {rows.map(([name, value, tone]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd className={tone}>{value}</dd>
            </div>
          ))}
        </dl>
        {s.closed < 30 && <p className="mt-3 text-muted">{w.few}</p>}
      </div>
      <div className="lg:col-span-2">
        {sure ? (
          <div role="alertdialog" aria-label={w.reset} className="paper-note flex flex-wrap items-center gap-3">
            <p className="flex-1 basis-72">{put(w.resetSure, { n: usdt(START_BALANCE) })}</p>
            <button type="button" className="btn btn-down" disabled={state.busy !== null} onClick={() => void reset().then(() => setSure(false))}>
              {w.resetYes}
            </button>
            <button type="button" autoFocus className="btn btn-line" onClick={() => setSure(false)}>
              {w.keep}
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-line" onClick={() => setSure(true)}>
            {w.reset}
          </button>
        )}
      </div>
    </div>
  );
}

export function Desk({ state, account, tab, onTab, onShow, locale, words: w }: Props) {
  const { act } = usePaperHost();
  const [sure, setSure] = useState(false);
  const open = account.active.filter((t) => t.status === "open");
  const waiting = account.active.filter((t) => t.status === "pending");
  const count = { open: open.length, waiting: waiting.length, past: 0, record: 0 };
  const isEmpty = { open: !open.length, waiting: !waiting.length, past: !account.recent.length, record: account.curve.length < 2 }[tab];
  return (
    <section aria-label={w.desk} id="desk">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={w.desk} className="flex max-w-full overflow-x-auto">
          {TABS.map((t) => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => onTab(t)} className="chip shrink-0 px-3 sm:px-4">
              {w.tabs[t]}
              {count[t] > 0 && <span className="num ml-1.5">{count[t]}</span>}
            </button>
          ))}
        </div>
        {account.active.length > 1 && !sure && (
          <button type="button" className="chip paper-end" onClick={() => setSure(true)}>
            {w.closeAll}
          </button>
        )}
      </div>
      {sure && (
        <div role="alertdialog" aria-label={w.closeAll} className="paper-note mt-4 flex flex-wrap items-center gap-3">
          <p className="flex-1 basis-72">{put(w.closeAllSure, { open: open.length, waiting: waiting.length })}</p>
          <button type="button" className="btn btn-down" disabled={state.busy !== null} onClick={() => void act("close-all", (c) => c.closeAll(crypto.randomUUID())).then(() => setSure(false))}>
            {state.busy === "close-all" ? w.sending : w.yes}
          </button>
          <button type="button" autoFocus className="btn btn-line" onClick={() => setSure(false)}>
            {w.keep}
          </button>
        </div>
      )}
      <div className="mt-5">
        {isEmpty && <p className="py-8 text-lg">{w.empty[tab]}</p>}
        {tab === "open" && <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">{open.map((t) => <OpenTrade key={t.id} t={t} state={state} onShow={onShow} words={w} />)}</ul>}
        {tab === "waiting" && <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">{waiting.map((t) => <Waiting key={t.id} t={t} state={state} onShow={onShow} words={w} />)}</ul>}
        {tab === "past" && !isEmpty && <History state={state} account={account} locale={locale} words={w} />}
        {tab === "record" && !isEmpty && <Record state={state} account={account} words={w} />}
      </div>
    </section>
  );
}

