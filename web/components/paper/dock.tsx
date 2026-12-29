"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { PaperTrade } from "@/lib/contracts";
import type { PaperState } from "@/lib/paper/session";
import { exitFor, ifClosed, nextRisk, stopTooClose } from "@/lib/paper/simple";
import { NAMES } from "./coins";
import { coinOf, money, showPrice, toneOf, whole } from "./format";
import { useCoinPrice, useIsCurrent, usePaperHost } from "./host";
import { Icon } from "./parts";
import { hints, learn, type Hint } from "./prefs";
import type { PanelProps } from "./simple";
import { problemText, put, type PaperWords } from "./words";

interface Props {
  panel: PanelProps;
  /** The running trade or waiting order on the chart. */
  trade: PaperTrade | null;
  /** More than one is open or waiting, so the sentence names its coin. */
  several: boolean;
  state: PaperState;
  /** Nobody has traded here yet. */
  fresh: boolean;
  /** The exact fields are open. */
  adjusting: boolean;
  onAdjust: () => void;
  onPick: (side: "long" | "short") => void;
  /** Up and down although a trade runs. */
  another: boolean;
  onAnother: (on: boolean) => void;
}

/**
 * The strip under the chart: up and down, then the plan, then the running trade. It only ever shows what can be done now.
 * The figures of a trade stand on its shape, so they are not said here again.
 */
export function Dock(props: Props) {
  const { order } = props.panel;
  const kind = order.mode === "simple" && order.chosen ? "plan" : props.trade && !props.another ? props.trade.status : "rest";
  const box = useRef<HTMLDivElement>(null);
  const acted = useRef(false);
  // The button that was pressed is gone after its step. The keyboard goes on in the next one instead of at the top of the page.
  useEffect(() => {
    if (acted.current && document.activeElement === document.body) box.current?.querySelector<HTMLElement>("section")?.focus({ preventScroll: true });
    acted.current = false;
  }, [kind]);
  return (
    <div ref={box} className="contents" onClick={() => (acted.current = true)}>
      <Strip {...props} />
    </div>
  );
}

function Strip({ panel, trade, several, state, fresh, adjusting, onAdjust, onPick, another, onAnother }: Props) {
  const { order, words: w } = panel;
  const simple = order.mode === "simple";
  const { chosen, room, aim } = order;
  const planning = simple && chosen;
  useEffect(() => {
    if (planning) learn("side");
    if (planning && room === null) learn("stop");
    if (planning && aim === null) learn("target");
  }, [planning, room, aim]);

  if (planning) return <Plan panel={panel} adjusting={adjusting} onAdjust={onAdjust} />;
  if (trade && !another) return trade.status === "open" ? <Running key={trade.id} t={trade} named={several} state={state} simple={simple} onAnother={() => onAnother(true)} words={w} /> : <Waits t={trade} named={several} state={state} simple={simple} onAnother={() => onAnother(true)} words={w} />;
  return (
    <section tabIndex={-1} data-keep-clear data-state="rest" aria-label={w.order} className={`paper-dock ${simple ? "" : "paper-only-phone"}`}>
      {simple && <Say id="side" always={fresh} coin={NAMES[coinOf(panel.order.draft.symbol)] ?? coinOf(panel.order.draft.symbol)} words={w} />}
      <div className="paper-dock-row">
        {(["long", "short"] as const).map((side) => (
          <button key={side} type="button" disabled={panel.market === null} data-side={side} title={side === "long" ? w.upHint : w.downHint} className="paper-way" onClick={() => onPick(side)}>
            <Icon name={side === "long" ? "up" : "down"} /> {side === "long" ? (simple ? w.up : w.long) : simple ? w.down : w.short}
          </button>
        ))}
        {trade && (
          <button type="button" aria-label={w.back} className="paper-tool" onClick={() => onAnother(false)}>
            <Icon name="close" />
          </button>
        )}
      </div>
    </section>
  );
}

/** One explanation, once. It goes when the thing is done, or on "Got it". */
function Say({ id, ok = false, always = false, coin = "", words: w }: { id: Hint | undefined; ok?: boolean; always?: boolean; coin?: string; words: PaperWords }) {
  const { seen } = hints.use();
  if (!id || (seen.includes(id) && !always)) return null;
  return (
    <p className="paper-say">
      {put(w.hints[id], { coin })}
      {ok && (
        <button type="button" className="paper-link" onClick={() => learn(id)}>
          {w.nice}
        </button>
      )}
    </p>
  );
}

const PLAN: Hint[] = ["usdt", "stop", "target"];

function Plan({ panel, adjusting, onAdjust }: Pick<Props, "panel" | "adjusting" | "onAdjust">) {
  const { order, stale, busy, opening, refusal, onPlace, words: w } = panel;
  const { draft: d, setDraft, plan } = order;
  const { seen } = hints.use();
  const passed = d.type === "market" && stopTooClose(d, plan);
  const problem = passed ? null : (plan.problem ?? (stale ? "no-price" : null));
  const ready = !problem && !passed && !busy;
  const step = (way: 1 | -1) => {
    setDraft((old) => ({ ...old, amount: nextRisk(old.amount, way) }));
  };
  const loss = plan.risk ?? (Number(panel.balance) * Number(d.amount || 0)) / 100;
  const wrong = refusal ?? problem;
  let note: ReactNode = null;
  if (passed)
    note = (
      <>
        {w.stopPassed}
        <button type="button" className="paper-link" onClick={() => order.setRoom(order.room ?? "normal")}>
          {w.setAgain}
        </button>
      </>
    );
  else if (wrong) note = problemText(w, wrong);
  else if (plan.capped) note = w.capped;
  else if (Number(d.amount) > 5) note = w.loseMuch;
  else if (d.type !== "market")
    note = (
      <>
        {put(w.waitsAt, { price: showPrice(Number(d.price)) })}
        <button type="button" className="paper-link" onClick={() => setDraft((old) => ({ ...old, type: "market", price: "" }))}>
          {w.nowInstead}
        </button>
      </>
    );
  return (
    <section tabIndex={-1} data-keep-clear data-state="plan" aria-label={w.order} className="paper-dock">
      <div role="status" className="contents">
        {note && <p className="paper-say">{note}</p>}
      </div>
      {!note && <Say id={PLAN.find((h) => !seen.includes(h))} ok words={w} />}
      <div className="paper-dock-row">
        <div className="paper-dock-tools">
          <div role="group" aria-label={w.lose} className="paper-risk">
            <button type="button" aria-label={w.less} title={w.less} disabled={nextRisk(d.amount, -1) === d.amount} className="paper-tool" onClick={() => step(-1)}>
              <Icon name="minus" />
            </button>
            <output>
              <span className="num">
                {w.canLose} <b>{whole(loss)} USDT</b>
              </span>
              <small className="num">{put(w.ofMoney, { n: String(Number(((loss / Number(panel.balance)) * 100).toFixed(1))) })}</small>
            </output>
            <button type="button" aria-label={w.more_} title={w.more_} disabled={nextRisk(d.amount, 1) === d.amount} className="paper-tool" onClick={() => step(1)}>
              <Icon name="plus" />
            </button>
          </div>
          <button type="button" aria-expanded={adjusting} className="paper-tool" onClick={onAdjust}>
            {w.adjust}
          </button>
          <button type="button" aria-label={w.cancelPlan} title={w.cancelPlan} className="paper-tool" onClick={order.clear}>
            <Icon name="close" />
          </button>
        </div>
        <button
          type="button"
          data-place
          disabled={!ready}
          className="paper-go"
          onClick={() => {
            PLAN.forEach(learn);
            onPlace();
          }}
        >
          {opening ? w.opening : busy ? w.sending : put(w.placeSimple, { side: d.side === "long" ? w.up : w.down })}
        </button>
      </div>
    </section>
  );
}

/** "If you close now, you lose 18.77", with the figure in its colour. */
function Stand({ t, named, words: w }: { t: PaperTrade; named: boolean; words: PaperWords }) {
  const price = useCoinPrice(t.symbol, true);
  const current = useIsCurrent();
  const now = price === null ? null : ifClosed(t, price);
  const [before, after] = (now !== null && now >= 0.005 ? w.stand.make : w.stand.lose).split("{n}");
  return (
    <p className="paper-stand">
      {named && `${coinOf(t.symbol)}: `}
      {before}
      <b className={`num ${current && now !== null ? toneOf(now) : "text-muted"}`}>{now === null ? "…" : money(Math.abs(now))}</b>
      {after}
    </p>
  );
}

interface RunProps {
  t: PaperTrade;
  named: boolean;
  state: PaperState;
  simple: boolean;
  onAnother: () => void;
  words: PaperWords;
}

/** Only what makes sense now: a stop when there is none, and the free ride once the trade is ahead. */
function Protect({ t, busy, words: w }: { t: PaperTrade; busy: boolean; words: PaperWords }) {
  const price = useCoinPrice(t.symbol);
  const { act } = usePaperHost();
  const sign = t.side === "long" ? 1 : -1;
  const entry = Number(t.entry);
  if (price === null) return null;
  if (t.stop === null)
    return (
      <button type="button" disabled={busy} className="paper-accent" onClick={() => void act(`edit:${t.id}`, (c) => c.edit(t.id, { stop: exitFor(t, "stop", price) }))}>
        {w.addStopHere}
      </button>
    );
  if ((ifClosed(t, price) ?? 0) <= 0 || (Number(t.stop) - entry) * sign >= 0) return null;
  return (
    <button type="button" disabled={busy} className="paper-tool" onClick={() => void act(`edit:${t.id}`, (c) => c.edit(t.id, { stop: t.entry }))}>
      {w.toEntry}
    </button>
  );
}

function Running({ t, named, state, simple, onAnother, words: w }: RunProps) {
  const { act } = usePaperHost();
  const busy = state.busy !== null;
  const coin = coinOf(t.symbol);
  const close = (percent: number) => {
    learn("costs");
    void act(`close:${t.id}`, (c) => c.close(t.id, percent, crypto.randomUUID()));
  };
  const checking = state.checking.includes(t.id);
  return (
    <section tabIndex={-1} data-keep-clear data-state="run" aria-label={w.running1} className="paper-dock">
      <div role="status" className="contents">
        {checking && <p className="paper-say">{w.checking}</p>}
      </div>
      {!checking && <Say id="costs" ok words={w} />}
      <div className="paper-dock-row">
        <Stand t={t} named={named} words={w} />
        <div className="paper-dock-tools">
          <button type="button" data-close disabled={busy} aria-label={put(w.closeIt, { coin })} className="paper-quiet" onClick={() => close(100)}>
            {state.busy === `close:${t.id}` ? w.sending : w.closeNow}
          </button>
          <button type="button" disabled={busy} aria-label={put(w.closeSome, { n: 50, coin })} className="paper-tool" onClick={() => close(50)}>
            {w.closeHalf}
          </button>
          <Protect t={t} busy={busy} words={w} />
          <Another simple={simple} onAnother={onAnother} words={w} />
        </div>
      </div>
    </section>
  );
}

function Waits({ t, named, state, simple, onAnother, words: w }: RunProps) {
  const { act } = usePaperHost();
  return (
    <section tabIndex={-1} data-keep-clear data-state="wait" aria-label={w.running1} className="paper-dock">
      <div className="paper-dock-row">
        <p className="paper-stand">
          {named && `${coinOf(t.symbol)}: `}
          {put(w.waitsAt, { price: showPrice(Number(t.price)) })}
        </p>
        <div className="paper-dock-tools">
          <button type="button" disabled={state.busy !== null} className="paper-quiet" onClick={() => void act(`cancel:${t.id}`, (c) => c.cancel(t.id))}>
            {w.cancel}
          </button>
          <Another simple={simple} onAnother={onAnother} words={w} />
        </div>
      </div>
    </section>
  );
}

/** In full mode on a wide screen the order panel is always there. */
const Another = ({ simple, onAnother, words: w }: Pick<RunProps, "simple" | "onAnother" | "words">) => (
  <button type="button" className={`paper-tool ${simple ? "" : "paper-only-phone"}`} onClick={onAnother}>
    {w.another}
  </button>
);
