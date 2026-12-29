import type { CSSProperties } from "react";
import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { firstBuy, type StoryWords } from "@/lib/ui/stories/first-buy";
import { walkThrough } from "@/lib/ui/walk";
import { candlePath } from "../kit/frame";
import { Again } from "./again";
import { Both } from "./both";
import { Fall } from "./fall";
import { List } from "./list";
import again from "./looks/again";
import both from "./looks/both";
import dots from "./looks/dots";
import fall from "./looks/fall";
import list from "./looks/list";
import order from "./looks/order";
import people from "./looks/people";
import quotes from "./looks/quotes";
import seller from "./looks/seller";
import tape from "./looks/tape";
import { Open } from "./open";
import { Order } from "./order";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

/** Lesson 1. A purchase in real time, then the search for what was bought, then the same moment again. */
function FirstBuy({ w, name, title, intro, parts }: StoryProps & { w: StoryWords }) {
  const [p1, p2, p3, p4, p5, p6] = parts;
  return (
    <>
      {Object.entries({ tape, list, seller, order, people, both, fall, again, dots, quotes }).map(([name, css]) => (
        <Look key={name} name={name} css={css} />
      ))}
      <Open w={w.open} name={name} example={w.example} />
      <Receipt title={title} slip={[[w.receipt.out, "−₹10,000"], [w.receipt.in, "+0.00125 BTC"], [w.receipt.none]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} />
        </Words>
      </Receipt>
      <Scene part={p1} words={w.words} set={w.list.do}>
        <List w={w.list} />
      </Scene>
      <Scene part={p2} words={w.words} className="scene-who">
        <Seller w={w.seller} />
      </Scene>
      <Scene part={p3} words={w.words} set={w.order.set}>
        <div className="shell">
          <Order w={w.order} />
        </div>
      </Scene>
      <Scene part={p4} words={w.words} set={w.people.line}>
        <People w={w.people} />
      </Scene>
      <Scene part={p5} words={w.words} set={w.both.set}>
        <div className="shell">
          <Both w={w.both} />
        </div>
      </Scene>
      <Scene part={p6} words={w.words} set={w.fall.set} className="scene-fall">
        <Fall w={w.fall} />
      </Scene>
      <Again w={w.again} coin={w.open.coin} />
      <Answer line={w.again.answer} slip={[[w.receipt.inNow, "₹2,000"], [w.receipt.stays, "₹8,000"], [w.again.carry]]} />
    </>
  );
}

const market = walkThrough([76, 78.4, 77.2, 79.4, 78.6, 80], 7, 12);
const [LOW, HIGH] = [75.4, 80.6];
const marketY = (p: number) => 10 + ((HIGH - p) / (HIGH - LOW)) * 180;
const marketDraw = (up: boolean) => market.map((c, i) => (c.close >= c.open === up ? candlePath(8 + i * 10.6, 6.6, 1.2, { high: marketY(c.high), low: marketY(c.low), open: marketY(c.open), close: marketY(c.close) }) : "")).join("");
const [marketUp, marketDown] = [marketDraw(true), marketDraw(false)];

/** One second, two people: the same chart, the same price, and opposite reasons. */
function Seller({ w }: { w: StoryWords["seller"] }) {
  return (
    <figure className="seller">
      <div className="seller-both" role="img" aria-label={w.alt}>
        {[
          [w.you, w.youThink, w.buy],
          [w.them, w.themThink, w.sell],
        ].map(([name, thought, act], i) => (
          <div key={name} className="seller-side" aria-hidden data-side={i ? "sell" : "buy"}>
            <p>
              <span>{name}</span>
              <b>{thought}</b>
            </p>
            <svg viewBox="0 0 400 200" preserveAspectRatio="xMaxYMid meet">
              <path d={[76, 77, 78, 79, 80].map((p) => `M0 ${marketY(p)}H400`).join("")} stroke="#fff" strokeOpacity={0.07} />
              <path d={marketUp} fill="var(--up)" />
              <path d={marketDown} fill="var(--down)" />
              <circle cx={8 + 34 * 10.6} cy={marketY(80)} r={11} fill="none" stroke="var(--gold)" strokeWidth={2.5} />
            </svg>
            <em>{act}</em>
          </div>
        ))}
        <p className="seller-deal num" aria-hidden>
          <span>11:42 pm</span>
          <b>₹80,00,000</b>
          <span>{w.deal}</span>
        </p>
      </div>
      <figcaption className="shell">
        <strong>{w.line}</strong> {w.next}
      </figcaption>
    </figure>
  );
}

const week = walkThrough([64, 70, 66, 74, 71, 78, 75, 52, 44, 49, 46, 51], 6, 33);
const weekY = (p: number) => 8 + ((81 - p) / 41) * 184;
const weekX = (i: number) => ((i + 0.5) / week.length) * 1000;
const weekDraw = (up: boolean) => week.map((c, i) => (c.close >= c.open === up ? candlePath(weekX(i), 9, 1.8, { high: weekY(c.high), low: weekY(c.low), open: weekY(c.open), close: weekY(c.close) }) : "")).join("");
const [weekUp, weekDown] = [weekDraw(true), weekDraw(false)];
/** From when to when each person is in, as shares of the chart. The fall runs from 55% to 73%. */
const STAY = [[0, 100], [30, 61]];

function People({ w }: { w: StoryWords["people"] }) {
  return (
    <figure className="people shell">
      <div role="img" aria-label={w.alt}>
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden>
          <path d={weekUp} fill="var(--up)" />
          <path d={weekDown} fill="var(--down)" />
        </svg>
        <ol aria-hidden>
          {w.rows.map(([does, end], i) => (
            <li key={does} style={{ "--from": `${STAY[i][0]}%`, "--long": `${STAY[i][1] - STAY[i][0]}%`, "--i": i } as CSSProperties} data-gone={i === 1}>
              <p>
                <b>{does}</b>
              </p>
              <i />
              <p>{end}</p>
            </li>
          ))}
        </ol>
      </div>
      <figcaption>{w.end}</figcaption>
    </figure>
  );
}

/** Where the three numbers of the task stand on a real screen. Prices as in the lesson about costs. */
function TaskPicture({ w }: { w: StoryWords["task"] }) {
  return (
    <figure className="task-look">
      <figcaption>{w.look}</figcaption>
      <dl className="num">
        <div data-side="ask">
          <dt>{w.ask}</dt>
          <dd>₹100.20</dd>
        </div>
        <div data-side="last">
          <dt>{w.last}</dt>
          <dd>₹100</dd>
        </div>
        <div data-side="bid">
          <dt>{w.bid}</dt>
          <dd>₹99.80</dd>
        </div>
      </dl>
      <p>
        {w.gap}: <b className="num">₹0.40</b> <span>{w.note}</span>
      </p>
    </figure>
  );
}

export default function story(locale: Locale, p: StoryProps): Story {
  const w = firstBuy(locale);
  return {
    body: <FirstBuy w={w} {...p} />,
    keep: w.keep,
    task: <TaskPicture w={w.task} />,
    // 16,000 dots, one for every coin that ₹8,000 would buy.
    next: { art: <div className="cliff-dots" role="img" aria-label={w.next.alt} />, lines: [w.next.left, w.next.coin], big: w.next.many, ask: w.next.ask, go: w.next.go },
  };
}
