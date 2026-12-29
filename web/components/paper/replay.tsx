"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { Locale, ReplayResponse } from "@/lib/contracts";
import { openProfit } from "@/lib/paper/account";
import { PaperFailure } from "@/lib/paper/client";
import { larger, REPLAY_STEPS, type ReplayInterval } from "@/lib/paper/day";
import { askReplay, createRun, savedDay } from "@/lib/paper/day-run";
import { swing } from "@/lib/paper/indicators";
import { orderOf, planOf, suggest, type Draft } from "@/lib/paper/plan";
import { MAX_LEVERAGE, REPLAY_BEFORE } from "@/lib/paper/rules";
import type { PaperState } from "@/lib/paper/session";
import { getSession } from "@/lib/ui/api";
import { href } from "@/lib/ui/i18n";
import { ChartView, type ChartControls } from "./chart";
import { Desk, type DeskTab } from "./desk";
import { coinOf, share, showPrice, signed, toneOf, usdt, when } from "./format";
import { PaperHostProvider, type PaperHost } from "./host";
import { linesOf, marksOf, type Moving } from "./lines";
import { MomentBox } from "./moments";
import { replayPaperWords, replayWords } from "./replay-words";
import { Money, prefs, Rules, SheetTop, Tools, useSavedRisk } from "./screen";
import { Ticket } from "./ticket";
import { problemText, put } from "./words";

const DAY = 86_400_000;
const STEPS = Object.keys(REPLAY_STEPS) as ReplayInterval[];
/** Candles a second. */
const SPEEDS = [1, 2, 4];
const dayText = (at: number) => new Date(at).toISOString().slice(0, 10);
const longDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** The latest day that is over, with room for its last candle. */
const lastDay = () => Date.parse(dayText(Date.now() - 5 * 60_000)) - DAY;
const firstDay = (since: number) => Math.ceil((since + REPLAY_BEFORE) / DAY) * DAY;
const randomDay = (since: number) => {
  const [from, to] = [firstDay(since), lastDay()];
  return dayText(from + Math.floor(Math.random() * ((to - from) / DAY + 1)) * DAY);
};

type Gate = "checking" | "signed-out" | "free" | "open";
type Trouble = "notFound" | "failed" | "offline" | "busy";

/** `coins` holds the first day of trading of each coin. */
export function ReplayScreen({ locale, coins }: { locale: Locale; coins: Record<string, number> }) {
  const r = replayWords[locale];
  const w = replayPaperWords[locale];
  const [gate, setGate] = useState<Gate>("checking");
  const [data, setData] = useState<ReplayResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | null>(null);

  const load = useCallback(async (symbol: string, day: string, until?: number) => {
    setLoading(true);
    setTrouble(null);
    try {
      setData(await askReplay(symbol, day, until));
    } catch (error) {
      const why = error instanceof PaperFailure ? error.problem : "";
      if (why === "UNAUTHENTICATED") setGate("signed-out");
      else if (why === "PRO_REQUIRED") setGate("free");
      else setTrouble(why === "NOT_FOUND" || why === "BAD_REQUEST" ? "notFound" : why === "RATE_LIMITED" ? "busy" : why === "offline" ? "offline" : "failed");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let here = true;
    const look = () =>
      getSession()
        .then((s) => {
          if (!here) return;
          setGate(!s.signedIn ? "signed-out" : s.pro ? "open" : "free");
          const before = savedDay.get();
          if (s.signedIn && s.pro && before) void load(before.symbol, before.day, before.at);
        })
        // The server decides when a day is asked for.
        .catch(() => here && setGate("open"));
    void look();
    const left = () => {
      savedDay.set(null);
      setData(null);
      setGate("signed-out");
    };
    window.addEventListener("cp:signed-out", left);
    return () => {
      here = false;
      window.removeEventListener("cp:signed-out", left);
    };
  }, [load]);

  return (
    <div data-room="signals" className="room-light paper-room">
      <div className="paper-shell">
        {data && gate === "open" ? (
          <Day
            key={`${data.symbol}|${data.day}`}
            data={data}
            locale={locale}
            onLeave={() => {
              savedDay.set(null);
              setData(null);
            }}
          />
        ) : (
          <div className="paper-setup">
            <h1>{r.title}</h1>
            <p className="lead mt-4">{r.sub}</p>
            {gate === "checking" ? (
              <p role="status" className="mt-8 text-lg">
                {w.connecting}
              </p>
            ) : gate === "open" ? (
              <Setup coins={coins} loading={loading} trouble={trouble} locale={locale} onStart={(symbol, day) => void load(symbol, day)} />
            ) : (
              <div className="paper-note mt-8 grid justify-items-start gap-4">
                <p className="text-lg">{gate === "free" ? r.pro : r.signIn}</p>
                <div className="flex flex-wrap gap-3">
                  {gate === "signed-out" && (
                    <Link href={href(locale, "/sign-in")} className="btn btn-solid">
                      {r.signInButton}
                    </Link>
                  )}
                  <Link href={href(locale, "/pro")} className={gate === "free" ? "btn btn-solid" : "btn btn-line"}>
                    {r.proButton}
                  </Link>
                </div>
              </div>
            )}
            <Link href={href(locale, "/paper-trading")} className="link mt-8 inline-flex min-h-11 items-center">
              {r.live}
            </Link>
          </div>
        )}
        <Rules words={w} />
      </div>
    </div>
  );
}

function Setup({ coins, loading, trouble, locale, onStart }: { coins: Record<string, number>; loading: boolean; trouble: Trouble | null; locale: Locale; onStart: (symbol: string, day: string) => void }) {
  const r = replayWords[locale];
  const symbols = Object.keys(coins);
  const [symbol, setSymbol] = useState(() => savedDay.get()?.symbol ?? symbols[0]);
  const [day, setDay] = useState(() => savedDay.get()?.day ?? randomDay(coins[symbols[0]]));
  const [min, max] = [dayText(firstDay(coins[symbol])), dayText(lastDay())];
  const pick = (next: string) => {
    setSymbol(next);
    if (day < dayText(firstDay(coins[next]))) setDay(randomDay(coins[next]));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!loading && day) onStart(symbol, day);
  };
  return (
    <form onSubmit={submit} className="mt-8 grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 font-bold">
          {r.coin}
          <select value={symbol} onChange={(e) => pick(e.target.value)} className="field">
            {symbols.map((s) => (
              <option key={s} value={s}>
                {coinOf(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 font-bold">
          {r.day}
          <input type="date" required min={min} max={max} value={day} onChange={(e) => setDay(e.target.value)} className="field" />
        </label>
      </div>
      <p className="text-muted">{put(r.dayRuns, { time: new Date(`${max}T00:00:00Z`).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) })}</p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={loading} className="btn btn-solid">
          {loading ? r.loading : r.start}
        </button>
        <button type="button" disabled={loading} onClick={() => setDay(randomDay(coins[symbol]))} className="btn btn-line">
          {r.random}
        </button>
      </div>
      {trouble && (
        <p role="alert" className="paper-note">
          {r[trouble]}
        </p>
      )}
    </form>
  );
}

function Day({ data, locale, onLeave }: { data: ReplayResponse; locale: Locale; onLeave: () => void }) {
  const { symbol, day, from } = data;
  const r = replayWords[locale];
  const w = replayPaperWords[locale];
  const coin = coinOf(symbol);
  const [run] = useState(() => createRun(data));
  const now = useSyncExternalStore(run.subscribe, run.get, run.get);
  const { price: market, over, playing, moments, problem } = now;
  const { account } = now.view;
  const [interval, setSize] = useState<ReplayInterval>("5m");
  const [speed, setSpeed] = useState(SPEEDS[0]);
  const [leaving, setLeaving] = useState(false);
  const view = prefs.use();
  const riskPercent = useSavedRisk(false);
  const chart = useRef<ChartControls>(null);
  const top = useRef<HTMLDivElement>(null);
  const step = REPLAY_STEPS[interval];
  // In braces: newer browsers return a promise here, and React would take it for a clean-up function.
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => void run.next(step), 1000 / speed);
    return () => clearInterval(timer);
  }, [run, playing, speed, step]);
  const host = useMemo<PaperHost>(() => ({ act: run.act, reset: run.reset, dismissMoment: run.dismissMoment, replay: { price: market } }), [run, market]);

  /* ---------- The order ---------- */

  const [draft, setDraft] = useState<Draft>(() => {
    const p = prefs.get();
    return { symbol, side: "long", type: "market", price: "", sizing: p.sizing, amount: p.amount, leverage: Math.min(MAX_LEVERAGE, p.leverage), stop: "", targets: [], trail: true, signalId: null, setup: null };
  });
  const [orderId, setOrderId] = useState(() => crypto.randomUUID());
  const [sheet, setSheet] = useState<"none" | "ticket">("none");
  const [tab, setTab] = useState<DeskTab>("open");
  const [focus, setFocus] = useState<string | null>(null);
  const [moving, setMoving] = useState<Moving>({});
  const plan = useMemo(() => planOf(draft, market, account), [draft, market, account]);
  const { active } = account;
  const shown = active.find((t) => t.id === focus) ?? active[0] ?? null;

  const place = async () => {
    if (!(await run.act("open", (c) => c.open(orderId, orderOf(draft, plan))))) return;
    setOrderId(crypto.randomUUID());
    prefs.set({ ...prefs.get(), leverage: draft.leverage, sizing: draft.sizing, amount: draft.amount });
    setTab(draft.type === "market" ? "open" : "waiting");
    setDraft({ ...draft, type: "market", price: "", stop: "", targets: [] });
    setFocus(null);
    setSheet("none");
  };
  const openTicket = (side: Draft["side"]) => {
    const next: Draft = side === draft.side ? draft : { ...draft, side, stop: "", targets: [] };
    const stop = next.stop || (next.sizing !== "risk" ? "" : suggest(next, "stop", market, swing(chart.current?.candles() ?? [])));
    setDraft({ ...next, stop });
    // Time stands still while someone decides.
    run.play(false);
    setSheet("ticket");
    top.current?.scrollIntoView({ block: "start" });
  };

  /* ---------- The chart ---------- */

  const candles = useMemo(() => larger(now.shown, step), [now.shown, step]);
  useEffect(() => {
    chart.current?.show(candles);
  }, [candles]);
  const handles = linesOf({ draft, setDraft, plan, shown: over ? null : shown, market, moving, setMoving, act: run.act, words: w });
  const marks = useMemo(() => marksOf([...active, ...account.recent]), [active, account.recent]);

  const state: PaperState = { status: "ready", guest: false, data: now.view, problem, busy: null, moments, away: [], checking: [], offer: 0, brought: null };
  const open = active.filter((t) => t.status === "open").reduce((sum, t) => sum + openProfit(t, market), 0);
  const first = now.shown.find((c) => c.openTime >= from)?.open ?? market;
  const count = account.stats.closed;
  const leave = () => (over || (active.length === 0 && account.recent.length === 0) ? onLeave() : setLeaving(true));

  return (
    <PaperHostProvider value={host}>
      <div ref={top} data-replay data-sheet={sheet} className="paper-grid" onKeyDown={(e) => e.key === "Escape" && setSheet("none")}>
        <header className="paper-head">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h1 className="!text-2xl !leading-none">{r.title}</h1>
            <span className="tag tag-example" title={w.virtualLong}>
              {w.virtual}
            </span>
            <button type="button" onClick={leave} className="link min-h-11">
              {r.another}
            </button>
          </div>
          <dl className="num flex flex-wrap gap-x-6 gap-y-1">
            <Money name={w.balance}>{usdt(account.balance)}</Money>
            <Money name={w.free}>{usdt(account.available)}</Money>
            <Money name={w.openResult}>
              <span className={toneOf(open)}>{signed(open)}</span>
            </Money>
          </dl>
        </header>

        <div className="paper-notes">
          {leaving && (
            <div role="alertdialog" aria-label={r.another} className="paper-note flex flex-wrap items-center gap-3">
              <p className="flex-1 basis-72">{r.leaveSure}</p>
              <button type="button" className="btn btn-down" onClick={onLeave}>
                {r.leaveYes}
              </button>
              <button type="button" autoFocus className="btn btn-line" onClick={() => setLeaving(false)}>
                {r.leaveNo}
              </button>
            </div>
          )}
          {over && (
            <section role="status" className="paper-note grid gap-3">
              <h2 className="!text-3xl">{r.over}</h2>
              <p className="text-lg font-semibold">
                {put(count > 0 ? r.overText : r.overNone, { result: signed(account.stats.totalResult), trades: count, coin, move: share(market / first - 1, 1) })}{" "}
                {account.recent.some((t) => t.fills.at(-1)?.actionId === "day-over") && r.overClosed}
              </p>
              <p className="text-muted">{r.luck}</p>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn btn-solid" onClick={onLeave}>
                  {r.another}
                </button>
                <button type="button" className="btn btn-line" onClick={() => void run.reset()}>
                  {r.again}
                </button>
              </div>
            </section>
          )}
          {problem && sheet !== "ticket" && (
            <p role="alert" className="paper-note flex flex-wrap items-center justify-between gap-3">
              {problemText(w, problem)}
              <button type="button" className="chip" onClick={() => run.dismissProblem()}>
                {w.nice}
              </button>
            </p>
          )}
        </div>

        <section className="paper-main" aria-label={`${coin}, ${longDay(day)}`}>
          <div className="paper-bar">
            <b className="text-3xl leading-none">{coin}</b>
            <span className="num text-2xl font-extrabold leading-none">{showPrice(market)}</span>
            <time dateTime={new Date(now.view.now).toISOString()} aria-label={r.clock} className="num ml-auto text-right font-semibold text-gold">
              {when(new Date(now.view.now).toISOString())} <span className="max-sm:hidden">{day.slice(0, 4)}</span>
            </time>
          </div>
          <Tools
            times={STEPS}
            chart={chart}
            interval={interval}
            studies={view.studies}
            onInterval={setSize}
            onStudy={(key) => prefs.set({ ...view, studies: { ...view.studies, [key]: !view.studies[key] } })}
            words={w}
          />
          <div className="paper-stage">
            <ChartView ref={chart} symbol={symbol} coin={coin} interval={interval} studies={view.studies} handles={handles} marks={marks} words={w} live={!over} empty={null} />
            {moments[0] && !over && sheet !== "ticket" && <MomentBox key={moments[0].key} moment={moments[0]} words={w} />}
          </div>
          {!over && (
          <div data-keep-clear role="group" aria-label={r.controls} className="paper-player">
            <button type="button" onClick={() => run.play(!playing)} className="btn btn-line">
              {playing ? r.pause : r.play}
            </button>
            <button
              type="button"
             
              onClick={() => {
                run.play(false);
                void run.next(step);
              }}
              className="btn btn-solid"
            >
              {r.next}
            </button>
            <div role="group" aria-label={r.speed} className="flex">
              {SPEEDS.map((s) => (
                <button key={s} type="button" aria-pressed={s === speed} aria-label={`${r.speed} ${s}x`} onClick={() => setSpeed(s)} className="paper-tool">
                  {s}x
                </button>
              ))}
            </div>
          </div>
          )}
        </section>

        <aside data-keep-clear data-name="ticket" aria-label={w.type} className="paper-panel paper-ticket">
          <SheetTop title={coin} onClose={() => setSheet("none")} words={w} />
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <Ticket
              draft={draft}
              setDraft={setDraft}
              plan={plan}
              market={market}
              swing={() => swing(chart.current?.candles() ?? [])}
              riskPercent={riskPercent}
              busy={false}
              refusal={over ? "day-over" : problem}
              stale={over}
              onPlace={() => void place()}
              words={w}
            />
          </div>
        </aside>

        <div data-keep-clear className="paper-desk">
          <Desk
            state={state}
            account={account}
            tab={tab}
            onTab={setTab}
            onShow={(t) => {
              setFocus(t.id);
              top.current?.scrollIntoView({ block: "start" });
            }}
            locale={locale}
            words={w}
          />
        </div>

        {!over && (
          <div data-keep-clear className="paper-thumb">
            <button type="button" data-side="long" className="paper-go" onClick={() => openTicket("long")}>
              ▲ {w.long}
            </button>
            <button type="button" data-side="short" className="paper-go" onClick={() => openTicket("short")}>
              ▼ {w.short}
            </button>
          </div>
        )}
      </div>
    </PaperHostProvider>
  );
}
