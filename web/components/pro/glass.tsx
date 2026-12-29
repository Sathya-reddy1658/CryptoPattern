import type { CSSProperties } from "react";
import { Bars, scale } from "@/components/scenes/bars";
import type { Locale } from "@/lib/contracts";
import { before, ENTRY, STOP, TARGETS, text, won } from "./demo-trade";

/** The stills of the PRO page: made-up trades on sheets of dark glass. Nothing here moves and nothing runs in the browser. */
const words = {
  en: {
    free: ["Free", "locked"],
    pro: ["PRO", "open"],
    coin: "Bitcoin",
    shut: "The plan opens here when the trade is over.",
    levels: { target: "Take profit {n}", entry: "Buy here", stop: "Give up here" },
    small: { target: "TP{n}", entry: "Entry", stop: "Stop" },
    past: "The past",
    hidden: "Still hidden",
    ask: "Buy, sell or wait? You decide here.",
    kinds: { late: "Bought too late", plan: "Had no plan", revenge: "Angry after a loss", stop: "Moved the stop" },
    lines: "Made money above the line, lost money below it",
  },
  hinglish: {
    free: ["Free", "band"],
    pro: ["PRO", "khula"],
    coin: "Bitcoin",
    shut: "Trade khatam hone par plan yahan khulega.",
    levels: { target: "Profit lo {n}", entry: "Yahan kharido", stop: "Yahan haar maano" },
    small: { target: "TP{n}", entry: "Entry", stop: "Stop" },
    past: "Beeta hua",
    hidden: "Abhi chhupa hai",
    ask: "Kharidna, bechna ya rukna? Faisla yahan.",
    kinds: { late: "Late kharida", plan: "Plan nahi tha", revenge: "Loss ke baad gussa", stop: "Stop khiskaya" },
    lines: "Line ke upar kamai, line ke neeche nuksaan",
  },
};

export function Lock() {
  return (
    <svg viewBox="0 0 40 48" aria-hidden className="glass-lock">
      <path d="M10 22v-8a10 10 0 0 1 20 0v8" fill="none" stroke="var(--gold)" strokeWidth={3} />
      <path d="M3 21h34v24H3z" fill="var(--gold)" />
      <path d="M20 29v8" stroke="#1d1000" strokeWidth={3} />
    </svg>
  );
}

const [LOW, HIGH] = [54_900, 65_100];
const y = scale(LOW, HIGH, 0);
const running = won.slice(0, before.length + 2);

/** The same signal twice: locked, as free sees it while it runs, and open, as PRO sees it. */
export function TwoPlates({ locale, example }: { locale: Locale; example: string }) {
  const t = words[locale];
  const lines = [
    ...TARGETS.map((price, i) => ({ of: "target" as const, price, n: String(i + 1) })).reverse(),
    { of: "entry" as const, price: ENTRY, n: "" },
    { of: "stop" as const, price: STOP, n: "" },
  ];
  return (
    <div className="plates">
      <div className="plate plate-shut">
        <p className="plate-name">
          {t.free[0]} <small>{t.free[1]}</small>
        </p>
        <div className="pane">
          <p className="plate-coin">
            <b className="big">BTC</b> <span>{t.coin}</span>
          </p>
          <div className="plate-lock">
            <Lock />
            <p>{t.shut}</p>
          </div>
        </div>
      </div>
      <div className="plate plate-open">
        <p className="plate-name">
          {t.pro[0]} <small>{t.pro[1]}</small>
        </p>
        <div className="pane">
          <p className="plate-coin">
            <b className="big">BTC</b> <span>{t.coin}</span>
            <i className="tag tag-example">{example}</i>
          </p>
          <div className="plate-chart">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <defs>
                <linearGradient id="gain">
                  <stop offset=".2" stopColor="var(--up)" stopOpacity={0} />
                  <stop offset="1" stopColor="var(--up)" stopOpacity={0.2} />
                </linearGradient>
                <linearGradient id="loss">
                  <stop offset=".2" stopColor="var(--down)" stopOpacity={0} />
                  <stop offset="1" stopColor="var(--down)" stopOpacity={0.26} />
                </linearGradient>
              </defs>
              <rect width={100} y={y(TARGETS[2])} height={y(ENTRY) - y(TARGETS[2])} fill="url(#gain)" />
              <rect width={100} y={y(ENTRY)} height={y(STOP) - y(ENTRY)} fill="url(#loss)" />
              <Bars bars={running} head={running.length} slot={2.05} y={y} />
            </svg>
            <ul className="num">
              {lines.map((l) => (
                <li key={l.price} data-of={l.of} style={{ top: `${y(l.price).toFixed(2)}%` }}>
                  <span>
                    {t.levels[l.of].replace("{n}", l.n)} <small>{t.small[l.of].replace("{n}", l.n)}</small>
                  </span>
                  <b>{text(l.price)}</b>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

const day = scale(55_000, 61_400, 0.06);
const SLOT = 100 / 40;

/** Market replay: a past day up to one candle, and the rest behind a black sheet. */
export function ReplayStill({ locale, example }: { locale: Locale; example: string }) {
  const t = words[locale];
  return (
    <div className="replay-still pane">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <Bars bars={before} head={before.length} slot={SLOT} y={day} />
      </svg>
      <p className="replay-past">
        {t.past} <i className="tag tag-example">{example}</i>
      </p>
      <div className="replay-sheet" style={{ left: `${before.length * SLOT + 0.8}%` }}>
        <p className="big">{t.hidden}</p>
        <p>{t.ask}</p>
      </div>
    </div>
  );
}

/** Results after fees, in percent, of the made-up trades that went against the plan. */
const MISTAKES = { late: [-1.2, -1.1, -1.4, -1.5], plan: [1.1, -1.6, -2.4], revenge: [-3.2, -4.1, -2.9], stop: [-3.4, -3.9, -4.0] };
const LONGEST = 11.3;
const signed = (v: number) => `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%`;

/** The journal's answer: one column for each mistake, one block for each trade, as long as it lost. */
export function MistakeStill({ locale }: { locale: Locale }) {
  const t = words[locale];
  return (
    <div className="mistakes pane">
      <p className="sr-only">{t.lines}</p>
      <ul className="num">
        {(Object.keys(MISTAKES) as (keyof typeof MISTAKES)[]).map((kind) => {
          const won = MISTAKES[kind].filter((v) => v > 0);
          const lost = MISTAKES[kind].filter((v) => v < 0).sort((a, b) => a - b);
          const block = (v: number) => <i key={v} style={{ "--size": Math.abs(v) / LONGEST } as CSSProperties} />;
          return (
            <li key={kind} data-worst={kind === "stop"}>
              <div className="mistakes-up">{won.map(block)}</div>
              <div className="mistakes-down">{lost.map(block)}</div>
              <p>
                {t.kinds[kind]} <b>{signed(MISTAKES[kind].reduce((s, v) => s + v, 0))}</b>
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
