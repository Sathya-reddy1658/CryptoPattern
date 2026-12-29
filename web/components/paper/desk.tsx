"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Locale, PaperAccount, PaperTrade } from "@/lib/contracts";
import { START_BALANCE } from "@/lib/paper/rules";
import { costsOf, exitFor, ifClosed, ifStopped, ifTargets, plannedLoss, verdictOf, whyOf } from "@/lib/paper/simple";
import { pastTrades, toJournal, type PaperState } from "@/lib/paper/session";
import { href } from "@/lib/ui/i18n";
import { coinOf, share, showPrice, signed, toneOf, usdt, when } from "./format";
import { useCoinPrice, useIsCurrent, usePaperHost } from "./host";
import { Icon, Term } from "./parts";
import { prefs } from "./prefs";
import { put, type PaperWords } from "./words";

export type DeskTab = "open" | "waiting" | "past" | "record";
interface Props {
  state: PaperState;
  account: PaperAccount;
  tab: DeskTab;
  onTab: (tab: DeskTab) => void;
  onShow: (t: PaperTrade) => void;
  /** Plays a finished trade again on the chart. */
  onWatch: (t: PaperTrade) => void;
  /** Folded on a wide screen: only the tabs are left. */
  folded: boolean;
  onFold: () => void;
  locale: Locale;
  words: PaperWords;
}
const TABS: DeskTab[] = ["open", "waiting", "past", "record"];

/** "Up" in simple mode, "Long 3x" in full mode. */
function SideTag({ t, words: w }: { t: PaperTrade; words: PaperWords }) {
  const { mode } = prefs.use();
  const up = t.side === "long";
  return <span className="text-sm font-semibold text-muted">{mode === "simple" ? (up ? w.up : w.down) : `${up ? w.long : w.short} ${t.leverage}x`}</span>;
}

/**
 * Open result of every running trade together. With `on`, the balance as it would be if all of them were closed now:
 * then the money at the top and "If you close now" are the same sum.
 */
export function OpenResult({ trades, on }: { trades: PaperTrade[]; on?: string }) {
  const symbols = [...new Set(trades.map((t) => t.symbol))];
  return symbols.length === 0 ? <>0.00</> : <Total key={symbols.join()} symbols={symbols} trades={trades} on={on} />;
}
/** Hooks cannot sit in a loop, so each coin reports to the next. */
function Total({ symbols, trades, on, sum = 0, known = true }: { symbols: string[]; trades: PaperTrade[]; on?: string; sum?: number; known?: boolean }) {
  const [symbol, ...rest] = symbols;
  const price = useCoinPrice(symbol);
  const next = sum + (price !== null ? trades.filter((t) => t.symbol === symbol).reduce((s, t) => s + (ifClosed(t, price) ?? 0), 0) : 0);
  const all = known && price !== null;
  if (rest.length > 0) return <Total symbols={rest} trades={trades} on={on} sum={next} known={all} />;
  // What a trade has already booked, its opening fee for one, is in the balance.
  if (on !== undefined) return <>{usdt(all ? Number(on) + next - trades.reduce((s, t) => s + Number(t.realised), 0) : on)}</>;
  return all ? <span className={toneOf(next)}>{signed(next)}</span> : <>…</>;
}

/** One value with its name. In the wide table the names stand once, above the column. */
function Cell({ name, area, children }: { name: string; area: string; children: React.ReactNode }) {
  return (
    <div className="paper-cell num" data-area={area}>
      <span className="paper-cell-name">{name}</span>
      {children}
    </div>
  );
}
/** A price, and below it what the whole trade makes there. */
const Level = ({ price, result, tone = "" }: { price: string; result: number | null; tone?: string }) => (
  <>
    <b className={tone}>{showPrice(Number(price))}</b>
    {result !== null && <small>{signed(result)}</small>}
  </>
);

function OpenTrade({ t, state, shown, onShow, words: w }: { t: PaperTrade; state: PaperState; shown: boolean; onShow: (t: PaperTrade) => void; words: PaperWords }) {
  const price = useCoinPrice(t.symbol, true);
  const { mode } = prefs.use();
  const current = useIsCurrent();
  const { act } = usePaperHost();
  const profit = price === null ? null : ifClosed(t, price);
  const sign = t.side === "long" ? 1 : -1;
  const entry = Number(t.entry);
  const coin = coinOf(t.symbol);
  const next = t.targets.find((x) => x.hitAt === null);
  const floor = t.stop ?? t.liquidation;
  // From the stop on the left to the next target on the right.
  const [left, right] = [floor ? Number(floor) : entry * (1 - sign * 0.05), next ? Number(next.price) : entry * (1 + sign * 0.05)];
  const spot = (p: number) => Math.min(100, Math.max(0, ((p - left) / (right - left)) * 100));
  const busy = state.busy !== null;
  const atEntry = t.stop !== null && (Number(t.stop) - entry) * sign >= 0;
  const add = (kind: "stop" | "target") =>
    price !== null && void act(`edit:${t.id}`, (c) => c.edit(t.id, kind === "stop" ? { stop: exitFor(t, kind, price) } : { targets: [{ price: exitFor(t, kind, price), share: 100 }] }));
  return (
    <li className="paper-row" data-kind="open" data-shown={shown || undefined}>
      <div className="paper-cell" data-area="name">
        <button type="button" className="paper-name" title={w.show} aria-label={`${coin}: ${w.show}`} onClick={() => onShow(t)}>
          {coin}
        </button>
        <SideTag t={t} words={w} />
        {t.imported && <span className="tag tag-plain">{w.brought}</span>}
      </div>
      <Cell area="size" name={w.size}>
        <b>{usdt(Number(t.remaining) * entry)}</b>
        {mode === "full" && t.liquidation && <small>{put(w.wipedAt, { price: showPrice(Number(t.liquidation)) })}</small>}
      </Cell>
      <Cell area="entry" name={w.entry}>
        <b>{showPrice(entry)}</b>
      </Cell>
      <Cell area="now" name={w.now}>
        <b>{price === null ? "…" : showPrice(price)}</b>
      </Cell>
      <Cell area="stop" name={w.stop}>
        {t.stop ? (
          <Level price={t.stop} result={ifStopped(t)} />
        ) : (
          <button type="button" disabled={busy || price === null} className="paper-mini" onClick={() => add("stop")}>
            {w.addStopHere}
          </button>
        )}
      </Cell>
      <Cell area="target" name={w.target1}>
        {next ? (
          <Level price={next.price} result={ifTargets(t)} />
        ) : (
          <button type="button" disabled={busy || price === null} className="paper-mini" onClick={() => add("target")}>
            {w.addTargetHere}
          </button>
        )}
      </Cell>
      <div className="paper-cell num" data-area="result">
        <span className="paper-cell-name">{w.result}</span>
        <b className={current ? toneOf(profit ?? 0) : "text-muted"}>{profit === null ? "…" : signed(profit)}</b>
      </div>
      <div className="paper-cell" data-area="acts">
        <div role="group" aria-label={`${w.closeCol} ${coin}`} className="paper-seg">
          {[25, 50].map((n) => (
            <button key={n} type="button" disabled={busy} aria-label={put(w.closeSome, { n, coin })} onClick={() => void act(`close:${t.id}`, (c) => c.close(t.id, n, crypto.randomUUID()))} className="num">
              {n}%
            </button>
          ))}
          <button type="button" disabled={busy} aria-label={put(w.closeIt, { coin })} onClick={() => void act(`close:${t.id}`, (c) => c.close(t.id, 100, crypto.randomUUID()))}>
            {state.busy === `close:${t.id}` ? "…" : w.all}
          </button>
        </div>
      </div>
      <div aria-hidden className="paper-track" style={{ "--entry": `${spot(entry)}%`, "--now": `${spot(price ?? entry)}%` } as React.CSSProperties} data-win={(profit ?? 0) >= 0}>
        <i />
        <i />
      </div>
      {(state.checking.includes(t.id) || (profit !== null && profit > 0 && t.stop !== null && !atEntry)) && (
        <div className="paper-row-note">
          {state.checking.includes(t.id) ? (
            <p role="status" className="font-semibold text-gold">
              {w.checking}
            </p>
          ) : (
            <button type="button" disabled={busy} className="paper-mini" onClick={() => void act(`edit:${t.id}`, (c) => c.edit(t.id, { stop: t.entry }))}>
              {w.toEntry}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function Waiting({ t, state, shown, onShow, words: w }: { t: PaperTrade; state: PaperState; shown: boolean; onShow: (t: PaperTrade) => void; words: PaperWords }) {
  const price = useCoinPrice(t.symbol);
  const { act } = usePaperHost();
  const coin = coinOf(t.symbol);
  return (
    <li className="paper-row" data-kind="waiting" data-shown={shown || undefined}>
      <div className="paper-cell" data-area="name">
        <button type="button" className="paper-name" title={w.show} aria-label={`${coin}: ${w.show}`} onClick={() => onShow(t)}>
          {coin}
        </button>
        <SideTag t={t} words={w} />
      </div>
      <Cell area="size" name={w.type}>
        <b>{w.types[t.type]}</b>
      </Cell>
      <Cell area="entry" name={w.price}>
        <b>{showPrice(Number(t.price))}</b>
        {price !== null && <small>{share(Number(t.price) / price - 1, 2)}</small>}
      </Cell>
      <Cell area="now" name={w.now}>
        <b>{price === null ? "…" : showPrice(price)}</b>
      </Cell>
      <Cell area="stop" name={w.stop}>
        <b>{t.stop ? showPrice(Number(t.stop)) : w.none}</b>
      </Cell>
      <Cell area="target" name={w.target1}>
        <b>{t.targets[0] ? showPrice(Number(t.targets[0].price)) : w.none}</b>
      </Cell>
      <Cell area="result" name={w.setAside}>
        <b>{usdt(t.margin)}</b>
      </Cell>
      <div className="paper-cell" data-area="acts">
        <button type="button" disabled={state.busy !== null} className="paper-mini" onClick={() => void act(`cancel:${t.id}`, (c) => c.cancel(t.id))}>
          {w.cancel}
        </button>
      </div>
      {state.checking.includes(t.id) && (
        <p role="status" className="paper-row-note font-semibold text-gold">
          {w.checking}
        </p>
      )}
    </li>
  );
}

/** Into the journal with one tap. A visitor needs an account for that. */
export function JournalButton({ t, state, locale, words: w, className }: { t: PaperTrade; state: PaperState; locale: Locale; words: PaperWords; className: string }) {
  const saved = state.data?.inJournal.includes(t.id);
  if (state.guest)
    return (
      <Link href={href(locale, "/sign-in")} className={className}>
        {w.journalSignIn}
      </Link>
    );
  return (
    <button type="button" disabled={saved || state.busy !== null} onClick={() => void toJournal(t, locale)} className={className}>
      {saved ? `✓ ${w.inJournal}` : state.busy === `journal:${t.id}` ? w.sending : w.journal}
    </button>
  );
}

/** What happened and why, in everyday words. The whole cost is said, and its parts open on a tap. */
export function Verdict({ t, words: w }: { t: PaperTrade; words: PaperWords }) {
  const { fees, gap, move } = costsOf(t);
  const result = Number(t.realised);
  const kind = verdictOf(t);
  const plan = plannedLoss(t);
  const figure = kind === "even" ? signed(result) : usdt(Math.abs(result));
  const [before, ...after] = put(w.verdict[kind], { plan: usdt(plan ?? 0), result: "|" }).split("|");
  const end = whyOf(t);
  const moved = Math.abs(move / (Number(t.fills[0].price) * Number(t.fills[0].qty))) * 100;
  // These two already say why.
  const why = kind === "more" || kind === "wide" || end === null ? "" : put(w.ended[end.why === "against" && t.stop === null ? "againstBare" : end.why], { way: end.rose ? w.rose : w.fell, move: moved < 0.01 ? put(w.under, { n: "0.01" }) : put(w.only, { n: moved.toFixed(2) }) });
  const lesson = kind in w.lesson ? put(w.lesson[kind as keyof typeof w.lesson], { plan: usdt(plan ?? 0) }) : "";
  const costs = Number(fees.toFixed(2)) + Number(gap.toFixed(2));
  return (
    <div className="paper-verdict">
      <p>
        {before}
        <b className={`num ${toneOf(result)}`}>{figure}</b>
        {after.join(figure)} {why}
      </p>
      {costs > 0 && (
        <details className="num">
          <summary>
            {put(w.costs[result > 0 ? "won" : move > 0.005 ? "against" : "lost"], { costs: usdt(costs) })}
            <Icon name="down" className="paper-fold size-4" />
          </summary>
          <p>
            {put(w.costs.parts, { fees: usdt(fees), gap: usdt(gap) })} {lesson}
          </p>
        </details>
      )}
    </div>
  );
}

function Past({ t, state, locale, onWatch, words: w }: { t: PaperTrade; state: PaperState; locale: Locale; onWatch: (t: PaperTrade) => void; words: PaperWords }) {
  const { replay } = usePaperHost();
  const done = t.status === "closed";
  const last = t.fills.at(-1);
  return (
    <li className="paper-past">
      <details>
        <summary>
          <b className="w-14">{coinOf(t.symbol)}</b>
          <SideTag t={t} words={w} />
          <span className="text-muted">{done && last ? put(w.fills[last.kind], { n: last.target ?? "" }) : w.cancelled}</span>
          <span className="num ml-auto text-sm text-muted">{when(t.closedAt!)}</span>
          <b className={`num min-w-22 text-right ${done ? toneOf(Number(t.realised)) : ""}`}>{done ? signed(t.realised) : "–"}</b>
          <Icon name="down" className="paper-fold size-4" />
        </summary>
        {t.fills.length > 0 && (
          <div className="px-4 pb-4">
            {done && <Verdict t={t} words={w} />}
            <div className="mt-2 overflow-x-auto">
              <table className="num w-full text-left text-[0.9375rem]">
                <tbody>
                  {t.fills.map((f) => (
                    <tr key={f.number} className="border-t border-white/10">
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
            {done && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="paper-quiet" onClick={() => onWatch(t)}>
                  {w.film.watch}
                </button>
                {!replay && <JournalButton t={t} state={state} locale={locale} words={w} className="paper-quiet" />}
              </div>
            )}
          </div>
        )}
      </details>
    </li>
  );
}

function History({ state, account, locale, onWatch, words: w }: Pick<Props, "state" | "account" | "locale" | "onWatch" | "words">) {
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
      <ul>
        {[...account.recent, ...older.trades.filter((t) => !known.has(t.id))].map((t) => (
          <Past key={t.id} t={t} state={state} locale={locale} onWatch={onWatch} words={w} />
        ))}
      </ul>
      {!replay && account.recent.length >= 50 && !older.done && (
        <button type="button" disabled={older.busy} onClick={() => void more()} className="paper-quiet m-4">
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
      <div role="img" aria-label={put(w.curveLabel, { from: usdt(start), to: usdt(values[values.length - 1]) })} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} className="relative mt-3 h-40 touch-pan-y">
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
  const rows: [string, string, string?, string?][] = [
    [w.stats.result, `${signed(s.totalResult)} USDT`, toneOf(Number(s.totalResult))],
    [w.stats.trades, String(s.closed)],
    [w.stats.wins, s.closed ? `${s.wins} (${Math.round((s.wins / s.closed) * 100)}%)` : "0"],
    [w.stats.averageWin, s.averageWin ? signed(s.averageWin) : w.none, s.averageWin ? "text-up" : ""],
    [w.stats.averageLoss, s.averageLoss ? signed(s.averageLoss) : w.none, s.averageLoss ? "text-down-soft" : ""],
    [w.stats.r, r === null ? w.none : signed(r), toneOf(r ?? 0)],
    [w.stats.fall, share(-s.largestFall, 1), "", "drawdown"],
    [w.stats.fees, `${usdt(s.totalFees)} USDT`],
    [w.stats.liquidations, String(s.liquidations)],
  ];
  return (
    <div className="paper-record">
      <Curve account={account} words={w} />
      <div>
        <dl className="paper-sum num">
          {rows.map(([name, value, tone, term]) => (
            <div key={name}>
              <dt>{term ? <Term id={term} words={w}>{name}</Term> : name}</dt>
              <dd className={tone}>{value}</dd>
            </div>
          ))}
        </dl>
        {s.closed < 30 && <p className="mt-3 text-muted">{w.few}</p>}
      </div>
      <div className="paper-reset">
        {sure ? (
          <div role="alertdialog" aria-label={w.reset} className="paper-note flex flex-wrap items-center gap-3">
            <p className="flex-1 basis-72">{put(w.resetSure, { n: usdt(START_BALANCE) })}</p>
            <button type="button" className="paper-quiet paper-end" disabled={state.busy !== null} onClick={() => void reset().then(() => {
              setSure(false);
              // With no trades left this list goes away, so the keyboard goes on at the chart.
              requestAnimationFrame(() => document.activeElement === document.body && document.querySelector<HTMLElement>(".paper-chart")?.focus({ preventScroll: true }));
            })}>
              {w.resetYes}
            </button>
            <button type="button" autoFocus className="paper-quiet" onClick={() => setSure(false)}>
              {w.keep}
            </button>
          </div>
        ) : (
          <button type="button" className="paper-quiet" onClick={() => setSure(true)}>
            {w.reset}
          </button>
        )}
      </div>
    </div>
  );
}

/** The names above the columns of the wide table. Cards on a phone carry their own. */
function Columns({ kind, words: w }: { kind: "open" | "waiting"; words: PaperWords }) {
  const names = kind === "open" ? [w.coin, w.size, w.entry, w.now, w.stop, w.target1, w.result, w.closeCol] : [w.coin, w.type, w.price, w.now, w.stop, w.target1, w.setAside, ""];
  const areas = ["name", "size", "entry", "now", "stop", "target", "result", "acts"];
  return (
    <div aria-hidden className="paper-row paper-columns" data-kind={kind}>
      {names.map((name, i) => (
        <span key={areas[i]} data-area={areas[i]} className="paper-cell">
          {name}
        </span>
      ))}
    </div>
  );
}

/** Open trades, waiting orders, history and statistics. Always partly visible below the chart. */
/**
 * Keeps the keyboard where it was. A button that is off while an order is sent loses the focus, and one that is gone
 * afterwards would throw it back to the top of the page: then the open list takes it.
 */
function useKeptFocus() {
  const last = useRef<{ el: HTMLElement; off: boolean } | null>(null);
  useEffect(() => {
    const seen = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      last.current = el.closest?.(".paper-room") ? { el, off: false } : null;
    };
    document.addEventListener("focusin", seen);
    return () => document.removeEventListener("focusin", seen);
  }, []);
  // After every change of the account or the tab. Prices do not come through here.
  useEffect(() => {
    const was = last.current;
    if (!was) return;
    if (was.el.isConnected && was.el.matches(":disabled")) was.off = true;
    else if (document.activeElement === document.body && (was.off || !was.el.isConnected)) {
      last.current = null;
      (was.el.isConnected ? was.el : document.querySelector<HTMLElement>('.paper-tab[aria-pressed="true"]'))?.focus({ preventScroll: true });
    }
  });
}

/** Which tabs have something in them. In simple mode the others are not shown. */
const filled = (account: PaperAccount): Record<DeskTab, boolean> => ({
  open: account.active.some((t) => t.status === "open"),
  waiting: account.active.some((t) => t.status === "pending"),
  past: account.recent.length > 0,
  record: account.recent.length > 0 && account.curve.length > 1,
});
/** Nobody has traded here yet. */
export const isFresh = (account: PaperAccount) => account.active.length === 0 && account.recent.length === 0;

export function Desk({ state, account, tab: asked, onTab, onShow, onWatch, shown, folded, onFold, locale, words: w }: Props & { shown: string | null }) {
  const { act } = usePaperHost();
  const [sure, setSure] = useState(false);
  useKeptFocus();
  const open = account.active.filter((t) => t.status === "open");
  const waiting = account.active.filter((t) => t.status === "pending");
  const count = { open: open.length, waiting: waiting.length, past: 0, record: 0 };
  const { mode } = prefs.use();
  const has = filled(account);
  const tabs = mode === "simple" ? TABS.filter((t) => has[t]) : TABS;
  const tab = tabs.includes(asked) ? asked : (tabs[0] ?? asked);
  const isEmpty = !has[tab];
  if (tabs.length === 0) return null;
  return (
    <section aria-label={w.desk} id="desk" className="flex min-h-0 flex-1 flex-col">
      <div className="paper-tabs">
        <div role="group" aria-label={w.desk} className="paper-tablist">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={!folded && tab === t}
              onClick={() => {
                onTab(t);
                if (folded) onFold();
              }}
              className="paper-tab"
            >
              {mode === "simple" && tabs.length === 1 ? w.yours : w.tabs[t]}
              {count[t] > 0 && <span className="num">{count[t]}</span>}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center">
          {account.active.length > 1 && !sure && !folded && (
            <button type="button" className="paper-tool text-sm" onClick={() => setSure(true)}>
              {w.closeAll}
            </button>
          )}
          <button type="button" aria-label={folded ? w.showDesk : w.hideDesk} title={folded ? w.showDesk : w.hideDesk} aria-expanded={!folded} className="paper-tool" onClick={onFold}>
            <Icon name={folded ? "up" : "down"} />
          </button>
        </div>
      </div>
      <div className="paper-scroll" hidden={folded} data-tab={tab}>
        {sure && (
          <div role="alertdialog" aria-label={w.closeAll} className="paper-note flex flex-wrap items-center gap-3">
            <p className="flex-1 basis-72">{put(w.closeAllSure, { open: open.length, waiting: waiting.length })}</p>
            <button type="button" className="paper-quiet paper-end" disabled={state.busy !== null} onClick={() => void act("close-all", (c) => c.closeAll(crypto.randomUUID())).then(() => setSure(false))}>
              {state.busy === "close-all" ? w.sending : w.sureYes}
            </button>
            <button type="button" autoFocus className="paper-quiet" onClick={() => setSure(false)}>
              {w.keep}
            </button>
          </div>
        )}
        {isEmpty && <p className="px-4 py-6">{w.empty[tab]}</p>}
        {tab === "open" && !isEmpty && (
          <>
            <Columns kind="open" words={w} />
            <ul>
              {open.map((t) => (
                <OpenTrade key={t.id} t={t} state={state} shown={shown === t.id} onShow={onShow} words={w} />
              ))}
            </ul>
          </>
        )}
        {tab === "waiting" && !isEmpty && (
          <>
            <Columns kind="waiting" words={w} />
            <ul>
              {waiting.map((t) => (
                <Waiting key={t.id} t={t} state={state} shown={shown === t.id} onShow={onShow} words={w} />
              ))}
            </ul>
          </>
        )}
        {tab === "past" && !isEmpty && <History state={state} account={account} locale={locale} onWatch={onWatch} words={w} />}
        {tab === "record" && !isEmpty && <Record state={state} account={account} words={w} />}
        {tab !== "record" && state.guest && (
          <p className="px-4 py-3 text-sm text-muted">
            {w.guest}{" "}
            <Link href={href(locale, "/sign-in")} className="link">
              {w.guestSignIn}
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
