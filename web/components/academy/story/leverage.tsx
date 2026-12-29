import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { leverageWords, type LeverageWords } from "@/lib/ui/stories/leverage";
import { walkThrough } from "@/lib/ui/walk";
import facts from "@/study/lesson-facts.json";
import { candlePath } from "../kit/frame";
import { Day } from "./day";
import { After, Days, Dial, Lever, Shadow, StopLine, type DayView } from "./leverage-hands";
import look from "./looks/leverage";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

type Falls = Record<"2pct" | "4pct" | "5pct" | "10pct" | "20pct", { days: number }>;
const view = (total: number, d: Falls): DayView => ({ total, hit: [d["20pct"], d["10pct"], d["5pct"], d["4pct"], d["2pct"]].map((x) => x.days) });
const { BTCUSDT: btc, ETHUSDT: eth } = facts;
/** In the order of the words: Bitcoin, Ethereum, Bitcoin since 2024, Bitcoin when it rises. */
const views = [view(btc.days, btc.dayFellFromOpenBy), view(eth.days, eth.dayFellFromOpenBy), view(btc.since2024.days, btc.since2024.fell), view(btc.days, btc.dayRoseFromOpenBy)];

/** Twenty times your money, one day, and the same day again with what came after. */
function Leverage({ w, name, title, intro, parts }: StoryProps & { w: LeverageWords }) {
  const [liquidation, often, right, costs, futures] = parts;
  return (
    <>
      <Look name="leverage" css={look} />
      <Day w={w.day} name={name} example={w.example} />
      <Receipt title={title} slip={[[w.slip.own, "₹5,000"], [w.slip.trade, "₹1,00,000"], [w.slip.later]]} />
      <section className="scene">
        <div className="shell pt-16">
          <p className="lever-head">{w.lever.head}</p>
          <Lever w={w.lever} />
        </div>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </section>
      <Scene part={liquidation} words={w.words} set={w.dial.set}>
        <Dial w={w.dial} />
      </Scene>
      <Scene part={often} words={w.words} set={w.days.set}>
        <div className="shell">
          <Days w={w.days} views={views} />
        </div>
      </Scene>
      <Scene part={right} words={w.words} set={w.after.set}>
        <div className="shell">
          <After w={w.after} />
        </div>
      </Scene>
      <Answer line={w.answer.line} slip={[[w.answer.sum, "100%"], [w.answer.with, "₹0"], [w.answer.without, "₹4,750"]]} />
      <Scene part={costs} words={w.words} set={w.shadow.set}>
        <div className="shell">
          <Shadow w={w.shadow} />
        </div>
      </Scene>
      <Scene part={futures} words={w.words} set={w.stop.set}>
        <div className="shell">
          <StopLine w={w.stop} />
        </div>
      </Scene>
    </>
  );
}

/** One daily bar with its start and its low, and the three falls of the task true to size. */
function OneDay({ w }: { w: LeverageWords["task"] }) {
  return (
    <figure className="task-look">
      <figcaption>{w.look}</figcaption>
      <div className="oneday num">
        <svg viewBox="0 0 150 200" role="img" aria-label={`${w.open}, ${w.low}`}>
          <path d={candlePath(24, 24, 2.4, { high: 14, open: 32, close: 120, low: 172 })} fill="var(--down)" />
          <path d="M44 32H64M44 172H64M54 32V172" stroke="#f6f1e8" strokeWidth={1.6} fill="none" />
          <text x={72} y={108} fontSize={24} fontWeight={800} fill="#f6f1e8">4%</text>
        </svg>
        <ul>
          <li>
            <p>{w.rows}</p>
          </li>
          {[[3, 33], [10, 10], [25, 4]].map(([x, fall]) => (
            <li key={x}>
              {x}x <b>{fall}%</b>
              <i style={{ width: `${(fall / 33) * 100}%` }} />
            </li>
          ))}
        </ul>
      </div>
      <p>
        ↑ {w.open} · ↓ {w.low} · {w.note}
      </p>
    </figure>
  );
}

const slide = walkThrough([99.6, 98.2, 98.9, 97, 97.6, 95.4, 96, 94.5], 5, 17);
const y = (p: number) => 24 + ((100.4 - p) / 7) * 300;
const path = (up: boolean) => slide.map((c, i) => (c.close >= c.open === up ? candlePath(12 + i * 18, 11, 1.8, { high: y(c.high), low: y(Math.max(94.3, c.low)), open: y(c.open), close: y(c.close) }) : "")).join("");

function NearStop({ w }: { w: LeverageWords["next"] }) {
  return (
    <div className="cliff-stop num" role="img" aria-label={w.alt}>
      <svg viewBox="0 0 660 340" preserveAspectRatio="none" aria-hidden>
        <path d={path(true)} fill="var(--up)" />
        <path d={path(false)} fill="var(--down)" />
        <path d={`M0 ${y(94)}H660`} stroke="var(--gold)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <p aria-hidden style={{ top: `${(y(94) / 340) * 100}%`, color: "var(--gold)" }}>
        {w.stop} ₹94
      </p>
    </div>
  );
}

export default function story(locale: Locale, p: StoryProps): Story {
  const w = leverageWords(locale);
  return {
    body: <Leverage w={w} {...p} />,
    keep: w.keep,
    task: <OneDay w={w.task} />,
    next: { art: <NearStop w={w.next} />, lines: w.next.lines, big: w.next.big, ask: w.next.ask, go: w.next.go },
  };
}
