"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { FullSignal, LiveInterval, Locale, PaperTrade, RiskSettingsResponse, SignalResponse } from "@/lib/contracts";
import { LIVE_PRICES_ON, loadFirstPrices, useLivePrice, useLiveState, useSteadyPrice } from "@/lib/live-prices";
import { FEEDS } from "@/lib/live-prices/feeds";
import { draftFromLink, readPaperLink } from "@/lib/paper/link";
import { draftFromSignal, suggest } from "@/lib/paper/plan";
import { START_BALANCE } from "@/lib/paper/rules";
import { usualMove } from "@/lib/paper/simple";
import { act, bringGuest, declineGuest, dismissBrought, dismissMoment, dismissProblem, retry, start, usePaper, type PaperState } from "@/lib/paper/session";
import { href } from "@/lib/ui/i18n";
import { OPEN_ASSISTANT } from "@/lib/ui/store";
import { PaperChart, type ChartControls } from "./chart";
import { CoinList, NAMES, useMoves } from "./coins";
import { Desk, JournalButton, OpenResult, TradeBar, type DeskTab } from "./desk";
import type { Studies } from "./draw";
import { coinOf, share, showPrice, toneOf, usdt } from "./format";
import { TradeFilm } from "./film";
import { Guide, GUIDE, GuideOffer, type GuideStep } from "./guide";
import { linesOf, marksOf, shapeOnChart, type Moving } from "./lines";
import { useDeskKeys } from "./keys";
import { Away, ends, MomentBox, MovedNote } from "./moments";
import { useOrder } from "./order";
import { Figure, Icon, NextStep, Pop, Rules, SheetTop, Splitter, Thumb, Toolbar, Virtual } from "./parts";
import { guideStore, LAYOUT, layout, prefs, type Mode, type Panel } from "./prefs";
import { SimplePanel, type PanelProps, type SimpleStep } from "./simple";
import { Ticket } from "./ticket";
import { paperWords, problemText, put, type PaperWords } from "./words";

const TIMES: LiveInterval[] = ["1m", "5m", "15m", "1h", "4h", "1d", "1w"];

export function PaperScreen({ locale, coins }: { locale: Locale; coins: readonly string[] }) {
  const w = paperWords[locale];
  const query = useSearchParams();
  const asked = query.get("symbol")?.toUpperCase() ?? "";
  const signalId = query.get("signal");
  const state = usePaper();
  useEffect(() => start(), []);
  // Every coin in the list has a price at once, not only after its first trade.
  useEffect(() => void loadFirstPrices(coins), [coins]);
  const signal = useSignal(signalId);
  const full = signal?.kind === "open" ? signal.signal : null;
  const given = useMemo(() => (signalId ? null : readPaperLink(query)), [signalId, query]);
  const symbol = full && coins.includes(full.symbol) ? full.symbol : coins.includes(asked) ? asked : coins[0];
  const pick = useCallback((next: string) => window.history.pushState(null, "", `?symbol=${next}`), []);

  return (
    <div className="paper-room">
      <div className="paper-shell">
        <Workspace key={`${symbol}|${full?.id ?? (given ? query : "")}`} symbol={symbol} signal={full} given={given} coins={coins} state={state} onPick={pick} locale={locale} words={w}>
          {signalId && (
            <p role="status" className="paper-note">
              {!signal
                ? w.signalLoading
                : signal.kind === "locked"
                  ? w.signalLocked
                  : signal.kind === "missing"
                    ? w.signalGone
                    : `${put(w.practising, { coin: signal.signal.coin, side: signal.signal.direction === "long" ? w.long : w.short })}. ${signal.signal.closedAt ? w.signalDone : ""}`}
            </p>
          )}
        </Workspace>
        <Rules words={w} />
      </div>
    </div>
  );
}

type SignalState = { id: string; kind: "locked" } | { id: string; kind: "missing" } | { id: string; kind: "open"; signal: FullSignal };
function useSignal(id: string | null): SignalState | null {
  const [found, setFound] = useState<SignalState | null>(null);
  useEffect(() => {
    if (!id) return;
    const stop = new AbortController();
    fetch(`/api/signals/${encodeURIComponent(id)}`, { signal: stop.signal })
      .then(async (r) => {
        if (!r.ok) return setFound({ id, kind: "missing" });
        const { signal } = (await r.json()) as SignalResponse;
        setFound(signal.locked ? { id, kind: "locked" } : { id, kind: "open", signal });
      })
      .catch(() => !stop.signal.aborted && setFound({ id, kind: "missing" }));
    return () => stop.abort();
  }, [id]);
  return found && found.id === id ? found : null;
}

/** PRO members have saved how much they risk. Everyone else starts at 1%. */
export function useSavedRisk(guest: boolean): string {
  const [percent, setPercent] = useState("1");
  useEffect(() => {
    if (guest) return;
    let here = true;
    fetch("/api/risk-settings")
      .then((r) => (r.ok ? (r.json() as Promise<RiskSettingsResponse>) : null))
      .then((r) => here && r?.settings && setPercent(String(Number((r.settings.riskPerTrade * 100).toFixed(2)))))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, [guest]);
  return percent;
}

interface WorkProps {
  symbol: string;
  signal: FullSignal | null;
  /** A trade the link brought along. */
  given: ReturnType<typeof readPaperLink>;
  coins: readonly string[];
  state: PaperState;
  onPick: (symbol: string) => void;
  locale: Locale;
  words: PaperWords;
  children: React.ReactNode;
}

const NO_TRADES: PaperTrade[] = [];
const START_MONEY = { balance: START_BALANCE, available: START_BALANCE };
const Coins = memo(CoinList);
export type Sheet = "none" | "ticket" | "coins";

function Workspace({ symbol, signal, given, coins, state, onPick, locale, words: w, children }: WorkProps) {
  const view = prefs.use();
  const { deskOpen } = layout.use();
  const { data } = state;
  const live = useSteadyPrice(symbol);
  const { status, feed, backup } = useLiveState();
  const market = live?.price ?? null;
  const riskPercent = useSavedRisk(state.guest);
  const chart = useRef<ChartControls>(null);
  const swingNow = useCallback(() => usualMove(chart.current?.candles() ?? []), []);
  const order = useOrder({ symbol, market, money: data?.account ?? START_MONEY, swing: swingNow, act });
  const { draft, plan } = order;
  // A signal or a link needs the live price first, to know which kind of order it is.
  const [filled, setFilled] = useState(false);
  if ((signal || given) && market !== null && !filled) {
    setFilled(true);
    order.fill((base) => (signal ? draftFromSignal(signal, market, base) : draftFromLink(given!, market, base)));
  }
  // A signal opens on the candles it was made for. Choosing another size goes back to the person's own.
  const [asMade, setAsMade] = useState<LiveInterval | null>(() => TIMES.find((t) => t === signal?.timeframe) ?? null);
  const interval = asMade ?? view.interval;
  const chooseInterval = (next: LiveInterval) => {
    setAsMade(null);
    prefs.set({ ...prefs.get(), interval: next });
  };
  // On a phone, a trade that came with the link is shown at once.
  const [sheet, setSheet] = useState<Sheet>(signal || given ? "ticket" : "none");
  const [step, setStep] = useState<SimpleStep>(1);
  const [tab, setTab] = useState<DeskTab>("open");
  const [focus, setFocus] = useState<string | null>(null);
  const [moving, setMoving] = useState<Moving>({});
  const [moved, setMoved] = useState<{ what: "stop" | "target" | "order"; id: string } | null>(null);
  const doneMoving = useCallback(() => setMoved(null), []);

  const active = data?.account.active ?? NO_TRADES;
  const here = useMemo(() => active.filter((t) => t.symbol === symbol), [active, symbol]);
  const shown = here.find((t) => t.id === focus) ?? here[0] ?? null;
  const movedTrade = moved && active.find((t) => t.id === moved.id);

  /* ---------- The guided first trade ---------- */

  const guide = guideStore.use();
  const [guided, setGuided] = useState<GuideStep | null>(null);
  const untouched = data !== null && active.length === 0 && data.account.recent.length === 0;
  const startGuide = () => {
    guideStore.set({ offered: true });
    if (order.mode !== "simple") order.setMode("simple");
    order.clear();
    setSheet("none");
    setGuided("side");
    top.current?.scrollIntoView({ block: "start" });
  };
  const nextGuide = () => {
    const next = GUIDE[GUIDE.indexOf(guided!) + 1] ?? null;
    if (next === "risk") setStep(2);
    if (next === "sum") setStep(3);
    setGuided(next);
  };
  // Doing it is as good as pressing Next.
  if (guided === "side" && order.chosen) setGuided("stop");
  else if (guided && guided !== "side" && guided !== "trade" && !order.chosen) setGuided("side");

  const place = async () => {
    const type = await order.place();
    if (!type) return;
    setTab(type === "market" ? "open" : "waiting");
    if (!deskOpen) layout.set({ ...layout.get(), deskOpen: true });
    setFocus(null);
    setSheet("none");
    setStep(1);
    if (guided) setGuided("trade");
  };

  const shape = shapeOnChart({ draft, plan, shown, moving, unit: Number(data?.account.balance ?? START_BALANCE) / 100, pull: order.pull, words: w });
  const handles = linesOf({ draft, setDraft: order.setDraft, plan, shown, market, moving, setMoving, act, simple: order.mode === "simple", onMoved: (what, id) => setMoved({ what, id }), words: w });
  const recent = data?.account.recent ?? NO_TRADES;
  const marks = useMemo(() => marksOf([...here, ...recent.filter((t) => t.symbol === symbol).slice(0, 10)]), [here, recent, symbol]);

  const top = useRef<HTMLDivElement>(null);
  const openSheet = (next: Exclude<Sheet, "none">) => {
    setSheet(next);
    top.current?.scrollIntoView({ block: "start" });
  };
  const showTrade = (t: PaperTrade) => {
    setFocus(t.id);
    if (t.symbol !== symbol) onPick(t.symbol);
    top.current?.scrollIntoView({ block: "start" });
  };
  // On a phone the order opens with a stop in place, so the first thing to decide is where the idea is wrong.
  const openTicket = (side: "long" | "short") => {
    if (order.mode === "simple") order.choose(side);
    else {
      const next = side === draft.side ? draft : { ...draft, side, stop: "", targets: [], signalId: null };
      order.setDraft({ ...next, stop: next.stop || (market === null || next.sizing !== "risk" ? "" : suggest(next, "stop", market, swingNow())) });
    }
    setStep(1);
    openSheet("ticket");
  };
  const pickCoin = useCallback(
    (s: string) => {
      setSheet("none");
      if (s !== symbol) onPick(s);
    },
    [symbol, onPick],
  );

  const stale = status !== "live";

  /* ---------- A finished trade, played again ---------- */

  const [picked, setPicked] = useState<PaperTrade | null>(null);
  // A new plan needs the chart, so an old trade makes way for good.
  if (picked && (order.chosen || sheet !== "none")) setPicked(null);
  const finished = state.moments.filter(ends);
  // It starts by itself when one trade has ended and nobody is busy with another one.
  const calm = sheet === "none" && !order.chosen && guided === null && here.length === 0;
  const film = picked ?? (calm && finished.length === 1 ? finished[0].trade : null);
  const closeFilm = useCallback(() => {
    setPicked(null);
    // With them goes what was said about the same trade before.
    const over = new Set(state.moments.filter(ends).map((m) => m.trade.id));
    state.moments.filter((m) => over.has(m.trade.id)).forEach((m) => dismissMoment(m.key));
  }, [state.moments]);
  const watch = (t: PaperTrade) => {
    setPicked(t);
    top.current?.scrollIntoView({ block: "start" });
  };

  useDeskKeys({ order, ready: !stale && state.busy === null && state.status === "ready", onPlace: () => void place(), chart, times: TIMES, onInterval: chooseInterval, off: film !== null || sheet !== "none" });
  const toggle = (key: keyof Studies) => prefs.set({ ...view, studies: { ...view.studies, [key]: !view.studies[key] } });
  const panel: PanelProps = {
    order,
    market,
    balance: data?.account.balance ?? START_BALANCE,
    swing: swingNow,
    riskPercent,
    busy: state.busy !== null || state.status !== "ready",
    opening: state.status === "loading",
    refusal: state.problem,
    stale,
    onPlace: () => void place(),
    words: w,
  };
  const openTrades = active.filter((t) => t.status === "open");

  return (
    <Frame sheet={sheet} onSheet={setSheet} ref={top}>
      <header className="paper-head">
        <div className="paper-title">
          <h1>{w.title}</h1>
          <Virtual words={w} />
        </div>
        <button type="button" aria-label={`${coinOf(symbol)}: ${w.coins}`} className="paper-pick" onClick={() => (matchMedia("(max-width: 1023px)").matches ? openSheet("coins") : layout.set({ ...layout.get(), coinsOpen: !layout.get().coinsOpen }))}>
          <b>{coinOf(symbol)}</b>
          <span className="paper-only-wide text-sm text-muted">{NAMES[coinOf(symbol)]}</span>
          <Icon name="down" className="size-4" />
        </button>
        <BigPrice symbol={symbol} stale={stale} words={w} />
        <LiveBadge words={w} />
        <dl className="paper-figures">
          <Figure name={w.balance} term="balance" words={w}>{data ? usdt(data.account.balance) : "…"}</Figure>
          <Figure name={w.free} term="free" words={w}>{data ? usdt(data.account.available) : "…"}</Figure>
          <Figure name={w.openResult} term="open" words={w}>{data ? <OpenResult trades={openTrades} /> : "…"}</Figure>
        </dl>
        <Pop label={w.menu} className="paper-tool gap-2" button={<><Icon name="menu" /><span className="paper-only-wide">{w.menu}</span></>}>
          <div className="paper-menu">
            <button type="button" onClick={startGuide}>{w.guideStart}</button>
            <Link href={href(locale, "/paper-trading/replay")}>{w.replayLink}</Link>
            <a href="#paper-rules" onClick={() => document.querySelector<HTMLDetailsElement>("#paper-rules")?.setAttribute("open", "")}>{w.how}</a>
            <button type="button" className="paper-ask" onClick={() => window.dispatchEvent(new Event(OPEN_ASSISTANT))}>{w.ask}</button>
            <button type="button" className="paper-only-wide" onClick={() => layout.set(LAYOUT)}>{w.sameLayout}</button>
          </div>
        </Pop>
      </header>

      <div className="paper-notes">
        {children}
        {state.away.length > 0 && <Away moments={state.away} words={w} />}
        {state.status === "failed" && (
          <p role="alert" className="paper-note flex flex-wrap items-center justify-between gap-3">
            {problemText(w, state.problem ?? "")}
            <button type="button" className="paper-quiet" onClick={() => void retry()}>
              {w.retry}
            </button>
          </p>
        )}
        {data && !data.upToDate && (
          <p role="status" className="paper-note">
            {w.behind}
          </p>
        )}
        {state.offer > 0 && (
          <div className="paper-note flex flex-wrap items-center gap-3">
            <p className="flex-1 basis-72">
              <b>{put(w.offer, { n: state.offer })}</b> {w.offerText}
            </p>
            <button type="button" className="paper-accent" disabled={state.busy !== null} onClick={() => void bringGuest()}>
              {state.busy === "import" ? w.sending : w.offerYes}
            </button>
            <button type="button" className="paper-quiet" onClick={declineGuest}>
              {w.offerNo}
            </button>
          </div>
        )}
        {state.brought && (
          <p role="status" className="paper-note flex flex-wrap items-center justify-between gap-3">
            <span>
              {put(w.broughtDone, { n: state.brought.imported })} {state.brought.skipped > 0 && put(w.broughtSkipped, { n: state.brought.skipped })}
            </span>
            <button type="button" className="paper-quiet" onClick={dismissBrought}>
              {w.nice}
            </button>
          </p>
        )}
        {state.problem && state.status === "ready" && sheet !== "ticket" && (
          <p role="alert" className="paper-note flex flex-wrap items-center justify-between gap-3">
            {problemText(w, state.problem)}
            <button type="button" className="paper-quiet" onClick={dismissProblem}>
              {w.nice}
            </button>
          </p>
        )}
        {untouched && !order.chosen && state.offer === 0 && !guide.offered && !guided && !signal && !given && <GuideOffer onStart={startGuide} onSkip={() => guideStore.set({ offered: true })} words={w} />}
      </div>

      <aside data-keep-clear data-name="coins" aria-label={w.coins} className="paper-panel paper-coins">
        <SheetTop title={w.coins} onClose={() => setSheet("none")} words={w} />
        <Split panel="coins" label={w.sizeCoins} />
        <Coins coins={coins} current={symbol} words={w} onPick={pickCoin} />
      </aside>

      <section data-keep-clear className="paper-main" aria-label={coinOf(symbol)}>
        <Toolbar times={TIMES} chart={chart} interval={interval} studies={view.studies} onInterval={chooseInterval} onStudy={toggle} words={w}>
          <p className="paper-only-phone paper-phone-money num">
            <Virtual words={w} /> {data ? usdt(data.account.balance) : "…"}
          </p>
        </Toolbar>
        <div className="paper-stage">
          {LIVE_PRICES_ON ? (
            <PaperChart
              ref={chart}
              symbol={symbol}
              coin={coinOf(symbol)}
              interval={interval}
              studies={view.studies}
              handles={handles}
              marks={marks}
              shape={shape}
              words={w}
            />
          ) : (
            <p className="grid h-full place-content-center px-6 text-center font-semibold">{w.chartOff}</p>
          )}
          <div className="paper-corner">
            {moved && movedTrade && <MovedNote key={`${moved.id}${moved.what}`} what={movedTrade.status === "pending" ? "order" : moved.what} trade={movedTrade} onDone={doneMoving} words={w} />}
            {sheet !== "ticket" && guided !== "trade" && !film && <MomentBox moments={state.moments} state={state} locale={locale} onWatch={watch} words={w} />}
          </div>
          {film && (
            <TradeFilm key={film.id} trade={film} unit={Number(data?.account.balance ?? START_BALANCE) / 100} onClose={closeFilm} words={w}>
              <JournalButton t={film} state={state} locale={locale} words={w} className="paper-quiet" />
            </TradeFilm>
          )}
        </div>
        <div className="paper-under">
          <NextStep>{order.chosen || (order.mode === "full" && draft.stop !== "") ? w.nextStep.shape : shown ? (shown.status === "open" ? w.nextStep.run : w.nextStep.wait) : order.mode === "full" ? w.nextStep.stop : w.nextStep.pick}</NextStep>
          <p className="paper-source">
            {feed && put(w.source, { name: feed.name })}
            {backup && feed && <b className="ml-2 text-gold">{put(w.backup, { name: feed.name, main: FEEDS[0].name })}</b>}
          </p>
        </div>
      </section>

      <OrderPanel panel={panel} coin={coinOf(symbol)} step={step} onStep={setStep} onClose={() => setSheet("none")} />

      <div data-keep-clear className="paper-desk">
        <Split panel="desk" label={w.sizeDesk} />
        {data ? (
          <Desk
            state={state}
            account={data.account}
            tab={tab}
            onTab={setTab}
            onShow={showTrade}
            onWatch={watch}
            shown={shown?.id ?? null}
            folded={!deskOpen}
            onFold={() => layout.set({ ...layout.get(), deskOpen: !deskOpen })}
            locale={locale}
            words={w}
          />
        ) : (
          <p role="status" className="px-4 py-6">
            {state.status === "loading" ? w.loading : ""}
          </p>
        )}
      </div>

      <Thumb onPick={openTicket} words={w}>
        <TradeBar trades={active} onOpen={() => document.getElementById("desk")?.scrollIntoView({ block: "start" })} words={w} />
      </Thumb>
      {guided && <Guide key={guided} step={guided} onNext={nextGuide} onStop={() => setGuided(null)} words={w} />}
    </Frame>
  );
}

/* ---------- The frame both screens share ---------- */

/** Market bar, coins, chart, order panel and trades. The sizes are the person's own and are remembered. */
export function Frame({ sheet, onSheet, replay = false, ref, children }: { sheet: Sheet; onSheet: (sheet: Sheet) => void; replay?: boolean; ref: React.RefObject<HTMLDivElement | null>; children: React.ReactNode }) {
  const size = layout.use();
  return (
    <div
      ref={ref}
      data-sheet={sheet}
      data-replay={replay || undefined}
      data-coins={size.coinsOpen ? undefined : "folded"}
      data-desk={size.deskOpen ? undefined : "folded"}
      className="paper-grid"
      style={{ "--coins": `${size.coins}px`, "--ticket": `${size.ticket}px`, "--desk": `${size.desk}px` } as CSSProperties}
      onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && onSheet("none")}
    >
      {children}
    </div>
  );
}

/** The edge of a panel. It finds the frame it sits in. */
export function Split({ panel, label }: { panel: Panel; label: string }) {
  const grid = useRef<HTMLElement>(null);
  const mark = useCallback((el: HTMLElement | null) => {
    grid.current = el?.closest<HTMLElement>(".paper-grid") ?? null;
  }, []);
  return (
    <div ref={mark} className="contents">
      <Splitter panel={panel} grid={grid} label={label} />
    </div>
  );
}

const MODES: Mode[] = ["simple", "full"];
/** The order panel, simple or full. On a phone it is a sheet over the lower half, so the lines stay in reach. */
export function OrderPanel({ panel, coin, step, onStep, onClose }: { panel: PanelProps; coin: string; step: SimpleStep; onStep: (step: SimpleStep) => void; onClose: () => void }) {
  const { order, words: w } = panel;
  const simple = order.mode === "simple";
  return (
    // Before anything is planned its lower part is empty, and the assistant may stand there.
    <aside data-keep-clear={order.mode === "full" || order.chosen ? "" : undefined} data-name="ticket" data-mode={order.mode} aria-label={w.order} className="paper-panel paper-ticket">
      <Split panel="ticket" label={w.sizeTicket} />
      <SheetTop title={`${coin} ${order.draft.side === "long" ? w.long : w.short}`} note={simple ? put(w.step, { n: step }) : undefined} onClose={onClose} words={w} />
      <div className="paper-mode">
        <h2 className="paper-only-wide">{w.order}</h2>
        <div role="group" aria-label={w.mode} className="paper-seg">
          {MODES.map((m) => (
            <button key={m} type="button" aria-pressed={order.mode === m} onClick={() => order.setMode(m)}>
              {w[m]}
            </button>
          ))}
        </div>
      </div>
      <div className="paper-scroll">{simple ? <SimplePanel {...panel} step={step} onStep={onStep} /> : <Ticket {...panel} />}</div>
    </aside>
  );
}

function BigPrice({ symbol, stale, words: w }: { symbol: string; stale: boolean; words: PaperWords }) {
  const live = useLivePrice(symbol, true);
  const moved = useMoves(live);
  return (
    <p className={`paper-now num ${stale ? "opacity-60" : ""}`}>
      <span key={moved?.price} className={`paper-big ${stale || moved?.up == null ? "" : moved.up ? "paper-tick-up" : "paper-tick-down"}`}>
        {live ? showPrice(live.price) : "…"}
      </span>
      {live?.change24h != null && (
        <span className={`font-semibold ${toneOf(live.change24h)}`}>
          {share(live.change24h, 2)} <span className="paper-day">{w.day}</span>
        </span>
      )}
    </p>
  );
}

function LiveBadge({ words: w }: { words: PaperWords }) {
  const { status } = useLiveState();
  return (
    <p role="status" data-status={status} className="paper-live">
      <i aria-hidden />
      <span>{w[status]}</span>
    </p>
  );
}
