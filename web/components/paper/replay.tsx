"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { Locale, PaperTrade, ReplayResponse } from "@/lib/contracts";
import { openProfit } from "@/lib/paper/account";
import { PaperFailure } from "@/lib/paper/client";
import { larger, REPLAY_STEPS, type ReplayInterval } from "@/lib/paper/day";
import { askReplay, createRun, savedDay } from "@/lib/paper/day-run";
import { suggest } from "@/lib/paper/plan";
import { FILM_STEPS } from "@/lib/paper/shape";
import { REPLAY_BEFORE } from "@/lib/paper/rules";
import { usualMove } from "@/lib/paper/simple";
import type { PaperState } from "@/lib/paper/session";
import { getSession } from "@/lib/ui/api";
import { href } from "@/lib/ui/i18n";
import { ChartView, type ChartControls } from "./chart";
import { Desk, TradeBar, type DeskTab } from "./desk";
import { coinOf, share, showPrice, signed, toneOf, usdt, when } from "./format";
import { PaperHostProvider, type PaperHost } from "./host";
import { TradeFilm } from "./film";
import { linesOf, marksOf, shapeOnChart, type Moving } from "./lines";
import { MomentBox, MovedNote } from "./moments";
import { useOrder } from "./order";
import { useDeskKeys } from "./keys";
import { Figure, Icon, NextStep, Rules, Thumb, Toolbar, Virtual } from "./parts";
import { layout, prefs } from "./prefs";
import { replayPaperWords, replayWords } from "./replay-words";
import { Frame, OrderPanel, Split, useSavedRisk, type Sheet } from "./screen";
import type { PanelProps, SimpleStep } from "./simple";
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
    <div className="paper-room">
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
                    <Link href={href(locale, "/sign-in")} className="paper-accent">
                      {r.signInButton}
                    </Link>
                  )}
                  <Link href={href(locale, "/pro")} className={gate === "free" ? "paper-accent" : "paper-quiet"}>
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
        <button type="submit" disabled={loading} className="paper-accent">
          {loading ? r.loading : r.start}
        </button>
        <button type="button" disabled={loading} onClick={() => setDay(randomDay(coins[symbol]))} className="paper-quiet">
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
  const host = useMemo<PaperHost>(() => ({ act: run.act, reset: run.reset, dismissMoment: run.dismissMoment, candles: async (_, step, start, end) => larger(run.get().shown, FILM_STEPS[step]).filter((c) => c.openTime >= start && c.openTime <= end), replay: { price: market } }), [run, market]);

  /* ---------- The order ---------- */

  const swingNow = useCallback(() => usualMove(chart.current?.candles() ?? []), []);
  const order = useOrder({ symbol, market, money: account, swing: swingNow, act: run.act });
  const { draft, plan } = order;
  const [sheet, setSheet] = useState<Sheet>("none");
  const [step3, setStep] = useState<SimpleStep>(1);
  const [tab, setTab] = useState<DeskTab>("open");
  const [focus, setFocus] = useState<string | null>(null);
  const [moving, setMoving] = useState<Moving>({});
  const [moved, setMoved] = useState<{ what: "stop" | "target" | "order"; id: string } | null>(null);
  const doneMoving = useCallback(() => setMoved(null), []);
  const { deskOpen } = layout.use();
  const { active } = account;
  const shown = active.find((t) => t.id === focus) ?? active[0] ?? null;
  const movedTrade = moved && active.find((t) => t.id === moved.id);

  const place = async () => {
    const type = await order.place();
    if (!type) return;
    setTab(type === "market" ? "open" : "waiting");
    if (!deskOpen) layout.set({ ...layout.get(), deskOpen: true });
    setFocus(null);
    setSheet("none");
    setStep(1);
  };
  const openTicket = (side: "long" | "short") => {
    if (order.mode === "simple") order.choose(side);
    else {
      const next = side === draft.side ? draft : { ...draft, side, stop: "", targets: [] };
      order.setDraft({ ...next, stop: next.stop || (next.sizing !== "risk" ? "" : suggest(next, "stop", market, swingNow())) });
    }
    // Time stands still while someone decides.
    run.play(false);
    setStep(1);
    setSheet("ticket");
    top.current?.scrollIntoView({ block: "start" });
  };

  // Here it only plays when asked, because the day itself is being played.
  const [film, setFilm] = useState<PaperTrade | null>(null);
  if (film && (order.chosen || sheet !== "none")) setFilm(null);
  const watch = (t: PaperTrade) => {
    run.play(false);
    setFilm(t);
    top.current?.scrollIntoView({ block: "start" });
  };

  useDeskKeys({ order, ready: !over, onPlace: () => void place(), chart, times: STEPS, onInterval: setSize, off: film !== null || leaving || sheet !== "none" });

  /* ---------- The chart ---------- */

  const candles = useMemo(() => larger(now.shown, step), [now.shown, step]);
  useEffect(() => {
    chart.current?.show(candles);
  }, [candles]);
  const handles = linesOf({ draft, setDraft: order.setDraft, plan, shown: over ? null : shown, market, moving, setMoving, act: run.act, simple: order.mode === "simple", onMoved: (what, id) => setMoved({ what, id }), words: w });
  const marks = useMemo(() => marksOf([...active, ...account.recent]), [active, account.recent]);

  const state: PaperState = { status: "ready", guest: false, data: now.view, problem, busy: null, moments, away: [], checking: [], offer: 0, brought: null };
  const open = active.filter((t) => t.status === "open").reduce((sum, t) => sum + openProfit(t, market), 0);
  const first = now.shown.find((c) => c.openTime >= from)?.open ?? market;
  const count = account.stats.closed;
  const leave = () => (over || (active.length === 0 && account.recent.length === 0) ? onLeave() : setLeaving(true));
  const panel: PanelProps = {
    order,
    market,
    balance: account.balance,
    swing: swingNow,
    riskPercent,
    busy: false,
    refusal: over ? "day-over" : problem,
    stale: over,
    onPlace: () => void place(),
    words: w,
  };
  const clock = new Date(now.view.now).toISOString();

  return (
    <PaperHostProvider value={host}>
      <Frame sheet={sheet} onSheet={setSheet} replay ref={top}>
        <header className="paper-head">
          <div className="paper-title">
            <h1>{r.title}</h1>
            <Virtual words={w} />
          </div>
          <b className="paper-coin-name">{coin}</b>
          <p className="paper-now num">
            <span className="paper-big">{showPrice(market)}</span>
          </p>
          <time dateTime={clock} aria-label={r.clock} className="num font-semibold text-gold">
            {when(clock)} <span className="paper-only-wide">{day.slice(0, 4)}</span>
          </time>
          <dl className="paper-figures">
            <Figure name={w.balance} term="balance" words={w}>{usdt(account.balance)}</Figure>
            <Figure name={w.free} term="free" words={w}>{usdt(account.available)}</Figure>
            <Figure name={w.openResult} term="open" words={w}>
              <span className={toneOf(open)}>{signed(open)}</span>
            </Figure>
          </dl>
          <button type="button" onClick={leave} className="paper-quiet paper-leave">
            {r.another}
          </button>
        </header>

        <div className="paper-notes">
          {leaving && (
            <div role="alertdialog" aria-label={r.another} className="paper-note flex flex-wrap items-center gap-3">
              <p className="flex-1 basis-72">{r.leaveSure}</p>
              <button type="button" className="paper-quiet paper-end" onClick={onLeave}>
                {r.leaveYes}
              </button>
              <button type="button" autoFocus className="paper-quiet" onClick={() => setLeaving(false)}>
                {r.leaveNo}
              </button>
            </div>
          )}
          {over && (
            <section role="status" className="paper-note grid gap-2">
              <h2 className="!text-2xl">{r.over}</h2>
              <p className="font-semibold">
                {put(count > 0 ? r.overText : r.overNone, { result: signed(account.stats.totalResult), trades: count, coin, move: share(market / first - 1, 1) })}{" "}
                {account.recent.some((t) => t.fills.at(-1)?.actionId === "day-over") && r.overClosed}
              </p>
              <p className="text-muted">{r.luck}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="paper-accent" onClick={onLeave}>
                  {r.another}
                </button>
                <button type="button" className="paper-quiet" onClick={() => void run.reset()}>
                  {r.again}
                </button>
              </div>
            </section>
          )}
          {problem && sheet !== "ticket" && (
            <p role="alert" className="paper-note flex flex-wrap items-center justify-between gap-3">
              {problemText(w, problem)}
              <button type="button" className="paper-quiet" onClick={() => run.dismissProblem()}>
                {w.nice}
              </button>
            </p>
          )}
        </div>

        <section data-keep-clear className="paper-main" aria-label={`${coin}, ${longDay(day)}`}>
          <Toolbar
            times={STEPS}
            chart={chart}
            interval={interval}
            studies={view.studies}
            onInterval={setSize}
            onStudy={(key) => prefs.set({ ...view, studies: { ...view.studies, [key]: !view.studies[key] } })}
            words={w}
          >
            <p className="paper-only-phone paper-phone-money num">
              <Virtual words={w} /> {usdt(account.balance)}
            </p>
          </Toolbar>
          <div className="paper-stage">
            <ChartView ref={chart} symbol={symbol} coin={coin} interval={interval} studies={view.studies} handles={handles} marks={marks} shape={over ? null : shapeOnChart({ draft, plan, shown, moving, unit: Number(account.balance) / 100, pull: order.pull, words: w })} words={w} live={!over} empty={null} />
            <div className="paper-corner">
              {moved && movedTrade && <MovedNote key={`${moved.id}${moved.what}`} what={movedTrade.status === "pending" ? "order" : moved.what} trade={movedTrade} onDone={doneMoving} words={w} />}
              {!over && !film && sheet !== "ticket" && <MomentBox moments={moments} state={state} locale={locale} onWatch={watch} words={w} />}
            </div>
            {film && <TradeFilm key={film.id} trade={film} unit={Number(account.balance) / 100} onClose={() => setFilm(null)} words={w} />}
          </div>
          <div className="paper-under">
            <NextStep>{over ? r.over : order.chosen || (order.mode === "full" && draft.stop !== "") ? w.nextStep.shape : shown ? (shown.status === "open" ? r.nextRun : r.nextWait) : order.mode === "full" ? w.nextStep.stop : r.nextPick}</NextStep>
          </div>
          {!over && (
            <div role="group" aria-label={r.controls} className="paper-player">
              <button type="button" onClick={() => run.play(!playing)} className="paper-quiet">
                <Icon name={playing ? "pause" : "play"} className="size-4" /> {playing ? r.pause : r.play}
              </button>
              <button
                type="button"
                onClick={() => {
                  run.play(false);
                  void run.next(step);
                }}
                className={order.chosen ? "paper-quiet" : "paper-accent"}
              >
                <Icon name="step" className="size-4" /> {r.next}
              </button>
              <div role="group" aria-label={r.speed} className="paper-seg">
                {SPEEDS.map((s) => (
                  <button key={s} type="button" aria-pressed={s === speed} aria-label={`${r.speed} ${s}x`} onClick={() => setSpeed(s)} className="num">
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <OrderPanel panel={panel} coin={coin} step={step3} onStep={setStep} onClose={() => setSheet("none")} />

        <div data-keep-clear className="paper-desk">
          <Split panel="desk" label={w.sizeDesk} />
          <Desk
            state={state}
            account={account}
            tab={tab}
            onTab={setTab}
            onWatch={watch}
            onShow={(t) => {
              setFocus(t.id);
              top.current?.scrollIntoView({ block: "start" });
            }}
            shown={over ? null : (shown?.id ?? null)}
            folded={!deskOpen}
            onFold={() => layout.set({ ...layout.get(), deskOpen: !deskOpen })}
            locale={locale}
            words={w}
          />
        </div>

        {!over && (
          <Thumb onPick={openTicket} words={w}>
            <TradeBar trades={active} onOpen={() => document.getElementById("desk")?.scrollIntoView({ block: "start" })} words={w} />
          </Thumb>
        )}
      </Frame>
    </PaperHostProvider>
  );
}
