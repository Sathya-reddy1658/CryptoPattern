"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { FullSignal, LiveInterval, Locale, PaperResponse, PaperTrade, RiskSettingsResponse, SignalResponse } from "@/lib/contracts";
import { LIVE_PRICES_ON, useLivePrice, useLiveState, useSteadyPrice } from "@/lib/live-prices";
import { FEEDS } from "@/lib/live-prices/feeds";
import type { PaperClient } from "@/lib/paper/client";
import { openProfit } from "@/lib/paper/account";
import { swing } from "@/lib/paper/indicators";
import { draftFromLink, readPaperLink } from "@/lib/paper/link";
import { draftFromSignal, orderOf, planOf, priceText, SHARES, suggest, type Draft, type Sizing } from "@/lib/paper/plan";
import { MAKER_FEE, MAX_LEVERAGE, SLIPPAGE, START_BALANCE, TAKER_FEE } from "@/lib/paper/rules";
import { act, bringGuest, declineGuest, dismissBrought, dismissProblem, retry, start, usePaper, type PaperState } from "@/lib/paper/session";
import { href } from "@/lib/ui/i18n";
import { createStore } from "@/lib/ui/store";
import { PaperChart, type ChartControls, type Handle } from "./chart";
import { CoinList, useMoves } from "./coins";
import { Desk, OpenResult, type DeskTab } from "./desk";
import type { ChartMark, Studies } from "./draw";
import { coinOf, share, showPrice, signed, toneOf, usdt } from "./format";
import { Away, MomentBox } from "./moments";
import { Ticket } from "./ticket";
import { paperWords, problemText, put, type PaperWords } from "./words";

const TIMES: LiveInterval[] = ["1m", "5m", "15m", "1h", "4h", "1d", "1w"];

/** What this device remembers about how someone likes to work. No trades. */
const prefs = createStore<{ interval: LiveInterval; studies: Studies; leverage: number; sizing: Sizing; amount: string }>("cp.paper.view", {
  interval: "5m",
  studies: { ema: false, bands: false, rsi: false, volume: true },
  leverage: 5,
  sizing: "risk",
  amount: "1",
});

export function PaperScreen({ locale, coins }: { locale: Locale; coins: readonly string[] }) {
  const w = paperWords[locale];
  const query = useSearchParams();
  const asked = query.get("symbol")?.toUpperCase() ?? "";
  const signalId = query.get("signal");
  const state = usePaper();
  useEffect(() => start(), []);
  const signal = useSignal(signalId);
  const full = signal?.kind === "open" ? signal.signal : null;
  const given = useMemo(() => (signalId ? null : readPaperLink(query)), [signalId, query]);
  const symbol = full && coins.includes(full.symbol) ? full.symbol : coins.includes(asked) ? asked : coins[0];
  const pick = useCallback((next: string) => window.history.pushState(null, "", `?symbol=${next}`), []);

  return (
    <div data-room="signals" className="room-light paper-room">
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
function useSavedRisk(guest: boolean): string {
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

function Workspace({ symbol, signal, given, coins, state, onPick, locale, words: w, children }: WorkProps) {
  const view = prefs.use();
  const { data } = state;
  const live = useSteadyPrice(symbol);
  const { status, feed, backup } = useLiveState();
  const market = live?.price ?? null;
  const riskPercent = useSavedRisk(state.guest);
  const chart = useRef<ChartControls>(null);
  const [draft, setDraft] = useState<Draft>(() => {
    const p = prefs.get();
    return { symbol, side: "long", type: "market", price: "", sizing: p.sizing, amount: p.amount, leverage: Math.min(MAX_LEVERAGE, p.leverage), stop: "", targets: [], trail: true, signalId: null, setup: null };
  });
  // A signal or a link needs the live price first, to know which kind of order it is.
  const [filled, setFilled] = useState(false);
  if ((signal || given) && market !== null && !filled) {
    setFilled(true);
    setDraft(signal ? draftFromSignal(signal, market, draft) : draftFromLink(given!, market, draft));
  }
  // A signal opens on the candles it was made for. Choosing another size goes back to the person's own.
  const [asMade, setAsMade] = useState<LiveInterval | null>(() => TIMES.find((t) => t === signal?.timeframe) ?? null);
  const interval = asMade ?? view.interval;
  const chooseInterval = (next: LiveInterval) => {
    setAsMade(null);
    prefs.set({ ...prefs.get(), interval: next });
  };
  // On a phone, a trade that came with the link is shown at once.
  const [sheet, setSheet] = useState<"none" | "ticket" | "coins">(signal || given ? "ticket" : "none");
  const [tab, setTab] = useState<DeskTab>("open");
  const [focus, setFocus] = useState<string | null>(null);
  /** Lines of a running trade, while they are dragged and until the change is saved. */
  const [moving, setMoving] = useState<Record<string, number>>({});
  /** One id for one planned trade: sending it again never opens a second. */
  const [orderId, setOrderId] = useState(() => crypto.randomUUID());

  const active = data?.account.active ?? NO_TRADES;
  const here = useMemo(() => active.filter((t) => t.symbol === symbol), [active, symbol]);
  const shown = here.find((t) => t.id === focus) ?? here[0] ?? null;
  const plan = useMemo(() => planOf(draft, market, data?.account ?? { balance: START_BALANCE, available: START_BALANCE }), [draft, market, data]);

  const edit = (next: Partial<Draft>) => setDraft((old) => ({ ...old, ...next }));
  const place = async () => {
    const ok = await act("open", (c) => c.open(orderId, orderOf(draft, plan)));
    if (!ok) return;
    setOrderId(crypto.randomUUID());
    prefs.set({ ...prefs.get(), leverage: draft.leverage, sizing: draft.sizing, amount: draft.amount });
    setTab(draft.type === "market" ? "open" : "waiting");
    setDraft({ ...draft, type: "market", price: "", stop: "", targets: [], signalId: null, setup: null });
    setFocus(null);
    setSheet("none");
  };

  /* ---------- Lines on the chart ---------- */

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
  const recent = data?.account.recent ?? NO_TRADES;
  const marks = useMemo<ChartMark[]>(
    () => [...here, ...recent.filter((t) => t.symbol === symbol).slice(0, 10)].flatMap((t) => t.fills.map((f) => ({ at: Date.parse(f.at), price: Number(f.price), buy: (f.kind === "entry") === (t.side === "long") }))),
    [here, recent, symbol],
  );

  const top = useRef<HTMLDivElement>(null);
  const openSheet = (next: "ticket" | "coins") => {
    setSheet(next);
    top.current?.scrollIntoView({ block: "start" });
  };
  const showTrade = (t: PaperTrade) => {
    setFocus(t.id);
    if (t.symbol !== symbol) onPick(t.symbol);
    top.current?.scrollIntoView({ block: "start" });
  };
  // On a phone the order opens with a stop in place, so the first thing to decide is the risk.
  const openTicket = (side: Draft["side"]) => {
    const next: Draft = side === draft.side ? draft : { ...draft, side, stop: "", targets: [], signalId: null };
    const stop = next.stop || (market === null || next.sizing !== "risk" ? "" : suggest(next, "stop", market, swing(chart.current?.candles() ?? [])));
    setDraft({ ...next, stop });
    openSheet("ticket");
  };

  const stale = status !== "live";
  const toggle = (key: keyof Studies) => prefs.set({ ...view, studies: { ...view.studies, [key]: !view.studies[key] } });
  const moment = state.moments[0];

  return (
    <div ref={top} data-sheet={sheet} className="paper-grid" onKeyDown={(e) => e.key === "Escape" && setSheet("none")}>
      <header className="paper-head">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h1 className="!text-2xl !leading-none">{w.title}</h1>
          <span className="tag tag-example" title={w.virtualLong}>
            {w.virtual}
          </span>
        </div>
        <dl className="num flex flex-wrap gap-x-6 gap-y-1">
          <Money name={w.balance}>{data ? usdt(data.account.balance) : "…"}</Money>
          <Money name={w.free}>{data ? usdt(data.account.available) : "…"}</Money>
          <Money name={w.openResult}>{data ? <OpenResult trades={active.filter((t) => t.status === "open")} /> : "…"}</Money>
        </dl>
      </header>

      <div className="paper-notes">
        {children}
        {state.away.length > 0 && <Away moments={state.away} words={w} />}
        {state.status === "failed" && (
          <p role="alert" className="paper-note flex flex-wrap items-center justify-between gap-3">
            {problemText(w, state.problem ?? "")}
            <button type="button" className="chip" onClick={() => void retry()}>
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
            <button type="button" className="btn btn-solid" disabled={state.busy !== null} onClick={() => void bringGuest()}>
              {state.busy === "import" ? w.sending : w.offerYes}
            </button>
            <button type="button" className="btn btn-line" onClick={declineGuest}>
              {w.offerNo}
            </button>
          </div>
        )}
        {state.brought && (
          <p role="status" className="paper-note flex flex-wrap items-center justify-between gap-3">
            <span>
              {put(w.broughtDone, { n: state.brought.imported })} {state.brought.skipped > 0 && put(w.broughtSkipped, { n: state.brought.skipped })}
            </span>
            <button type="button" className="chip" onClick={dismissBrought}>
              {w.nice}
            </button>
          </p>
        )}
        {state.problem && state.status === "ready" && sheet !== "ticket" && (
          <p role="alert" className="paper-note flex flex-wrap items-center justify-between gap-3">
            {problemText(w, state.problem)}
            <button type="button" className="chip" onClick={dismissProblem}>
              {w.nice}
            </button>
          </p>
        )}
      </div>

      <aside data-keep-clear data-name="coins" aria-label={w.coins} className="paper-panel paper-coins">
        <SheetTop title={w.coins} onClose={() => setSheet("none")} words={w} />
        <CoinList
          coins={coins}
          current={symbol}
          words={w}
          onPick={(s) => {
            setSheet("none");
            if (s !== symbol) onPick(s);
          }}
        />
      </aside>

      <section className="paper-main" aria-label={coinOf(symbol)}>
        <div className="paper-bar">
          <button type="button" className="paper-pick" onClick={() => openSheet("coins")}>
            <b className="text-3xl leading-none">{coinOf(symbol)}</b>
            <span aria-hidden className="paper-only-phone text-gold">
              ▼
            </span>
          </button>
          <BigPrice symbol={symbol} stale={stale} words={w} />
          <LiveBadge words={w} />
        </div>
        <Tools chart={chart} interval={interval} studies={view.studies} onInterval={chooseInterval} onStudy={toggle} words={w} />
        <div className="paper-stage">
          {LIVE_PRICES_ON ? (
            <PaperChart ref={chart} symbol={symbol} coin={coinOf(symbol)} interval={interval} studies={view.studies} handles={handles} marks={marks} words={w} />
          ) : (
            <p className="grid h-full place-content-center px-6 text-center font-semibold">{w.chartOff}</p>
          )}
          {moment && sheet !== "ticket" && <MomentBox key={moment.key} moment={moment} words={w} />}
        </div>
        <p className="px-3 py-2 text-sm text-muted">
          {feed && put(w.source, { name: feed.name })}
          {backup && feed && <b className="ml-2 text-gold">{put(w.backup, { name: feed.name, main: FEEDS[0].name })}</b>}
        </p>
      </section>

      <aside data-keep-clear data-name="ticket" aria-label={w.type} className="paper-panel paper-ticket">
        <SheetTop title={coinOf(symbol)} onClose={() => setSheet("none")} words={w} />
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <Ticket
            draft={draft}
            setDraft={setDraft}
            plan={plan}
            market={market}
            swing={() => swing(chart.current?.candles() ?? [])}
            riskPercent={riskPercent}
            busy={state.busy !== null || state.status !== "ready"}
            refusal={state.problem}
            stale={stale}
            onPlace={() => void place()}
            words={w}
          />
        </div>
      </aside>

      <div data-keep-clear className="paper-desk">
        {data ? (
          <Desk state={state} account={data.account} tab={tab} onTab={setTab} onShow={showTrade} locale={locale} words={w} />
        ) : (
          <p role="status" className="py-8 text-lg">
            {state.status === "loading" ? w.loading : ""}
          </p>
        )}
        {data && state.guest && (
          <p className="mt-6">
            {w.guest}{" "}
            <Link href={href(locale, "/sign-in")} className="link">
              {w.guestSignIn}
            </Link>
          </p>
        )}
      </div>

      <div data-keep-clear className="paper-thumb">
        <button type="button" data-side="long" className="paper-go" onClick={() => openTicket("long")}>
          ▲ {w.long}
        </button>
        <button type="button" data-side="short" className="paper-go" onClick={() => openTicket("short")}>
          ▼ {w.short}
        </button>
      </div>
    </div>
  );
}

function SheetTop({ title, onClose, words: w }: { title: string; onClose: () => void; words: PaperWords }) {
  return (
    <div className="paper-sheet-top">
      <b className="text-xl">{title}</b>
      <button type="button" className="min-h-11 px-2 font-semibold" onClick={onClose}>
        {w.close}
      </button>
    </div>
  );
}

function Money({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{name}</dt>
      <dd className="text-lg font-bold leading-tight">{children}</dd>
    </div>
  );
}

function BigPrice({ symbol, stale, words: w }: { symbol: string; stale: boolean; words: PaperWords }) {
  const live = useLivePrice(symbol, true);
  const moved = useMoves(live);
  return (
    <p className={`num flex items-baseline gap-3 ${stale ? "opacity-60" : ""}`}>
      <span key={moved?.price} className={`px-1 text-2xl font-extrabold leading-none ${stale || moved?.up == null ? "" : moved.up ? "paper-tick-up" : "paper-tick-down"}`}>
        {live ? showPrice(live.price) : "…"}
      </span>
      {live?.change24h != null && (
        <span className={`font-semibold ${toneOf(live.change24h)}`}>
          {share(live.change24h, 2)} <span className="paper-day text-sm text-muted">{w.day}</span>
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
      {w[status]}
    </p>
  );
}

function Tools({ chart, interval, studies, onInterval, onStudy, words: w }: { chart: RefObject<ChartControls | null>; interval: LiveInterval; studies: Studies; onInterval: (i: LiveInterval) => void; onStudy: (key: keyof Studies) => void; words: PaperWords }) {
  return (
    <div className="paper-tools">
      <div role="group" aria-label={w.times} className="flex">
        {TIMES.map((t) => (
          <button key={t} type="button" aria-pressed={t === interval} onClick={() => onInterval(t)} className="paper-tool">
            {t}
          </button>
        ))}
      </div>
      <details className="paper-studies">
        <summary className="paper-tool">{w.studies}</summary>
        <div>
          {(Object.keys(w.study) as (keyof Studies)[]).map((key) => (
            <label key={key} className="flex min-h-11 items-center gap-3 px-3">
              <input type="checkbox" checked={studies[key]} onChange={() => onStudy(key)} className="size-5 accent-[var(--gold)]" />
              {w.study[key]}
            </label>
          ))}
        </div>
      </details>
      <div className="flex">
        <button type="button" aria-label={w.zoomOut} className="paper-tool" onClick={() => chart.current?.zoom(1.35)}>
          −
        </button>
        <button type="button" aria-label={w.zoomIn} className="paper-tool" onClick={() => chart.current?.zoom(0.74)}>
          +
        </button>
        <button type="button" aria-label={w.latest} className="paper-tool" onClick={() => chart.current?.latest()}>
          ⇥
        </button>
      </div>
    </div>
  );
}

function Rules({ words: w }: { words: PaperWords }) {
  const part = (v: string) => `${Number((Number(v) * 100).toFixed(3))}%`;
  const values = { start: usdt(START_BALANCE), taker: part(TAKER_FEE), maker: part(MAKER_FEE), slip: part(SLIPPAGE) };
  return (
    <details className="paper-rules">
      <summary className="display min-h-14 py-3 text-2xl">{w.how}</summary>
      <ul className="grid max-w-[70ch] gap-3 pb-6">
        {w.howList.map((line) => (
          <li key={line}>{put(line, values)}</li>
        ))}
      </ul>
    </details>
  );
}
