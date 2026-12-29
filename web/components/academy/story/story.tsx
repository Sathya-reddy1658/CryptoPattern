import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Mdx } from "@/components/content/mdx";
import type { Section } from "@/lib/ui/sections";
import type { StoryWords } from "@/lib/ui/stories/first-buy";
import { walkThrough } from "@/lib/ui/walk";
import { SaveCard } from "../kit/keep";
import { candlePath } from "../kit/frame";
import { Again } from "./again";
import { Both } from "./both";
import { Fall } from "./fall";
import { List } from "./list";
import { Open } from "./open";
import { Order } from "./order";
import "../kit/kit.css";
import "./story.css";

/** The complete words of a part, folded under its scene. */
function Words({ label, name, children }: { label: string; name?: string; children: ReactNode }) {
  return (
    <details className="part-words">
      <summary className="shell">
        {label}
        {name && <span className="sr-only">: {name}</span>}
      </summary>
      <div className="shell">{children}</div>
    </details>
  );
}

function Scene({ part, w, set, className = "", children }: { part: Section; w: StoryWords; set?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`scene ${className}`}>
      <div className="scene-head shell">
        <h2 id={part.id}>{part.heading}</h2>
        {set && <p>{set}</p>}
      </div>
      {children}
      <Words label={w.words} name={part.heading}>
        <Mdx source={part.md} designed />
      </Words>
    </section>
  );
}

/** Lesson 1. A purchase in real time, then the search for what was bought, then the same moment again. */
export function FirstBuy({ w, name, title, intro, parts }: { w: StoryWords; name: string; title: ReactNode; intro: string; parts: Section[] }) {
  const [what, who, order, people, both, fall] = parts;
  return (
    <>
      <Open w={w.open} name={name} example={w.example} />
      <section className="scene receipt" id="what">
        <div className="shell">
          {title}
          <div className="receipt-slip">
            <p>
              {w.receipt.out} <b className="num">−₹10,000</b>
            </p>
            <p>
              {w.receipt.in} <b className="num">+0.00125 BTC</b>
            </p>
            <p>{w.receipt.none}</p>
          </div>
        </div>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} />
        </Words>
      </section>
      <Scene part={what} w={w} set={w.list.do}>
        <List w={w.list} />
      </Scene>
      <Scene part={who} w={w} className="scene-who">
        <Seller w={w.seller} />
      </Scene>
      <Scene part={order} w={w} set={w.order.set}>
        <div className="shell">
          <Order w={w.order} />
        </div>
      </Scene>
      <Scene part={people} w={w} set={w.people.line}>
        <People w={w.people} />
      </Scene>
      <Scene part={both} w={w} set={w.both.set}>
        <div className="shell">
          <Both w={w.both} />
        </div>
      </Scene>
      <Scene part={fall} w={w} set={w.fall.set} className="scene-fall">
        <Fall w={w.fall} />
      </Scene>
      <Again w={w.again} coin={w.open.coin} />
      <section className="answer">
        <div className="shell">
          <p className="answer-line">{w.again.answer}</p>
          <div className="receipt-slip">
            <p>
              {w.receipt.inNow} <b className="num">₹2,000</b>
            </p>
            <p>
              {w.receipt.stays} <b className="num">₹8,000</b>
            </p>
            <p>{w.again.carry}</p>
          </div>
        </div>
      </section>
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

/** One sentence to keep. The two others stay smaller, and all three go into the picture. */
export function KeepOne({ w, slug, title, lines, note, glow, save }: { w: StoryWords; slug: string; title: string; lines: string[]; note: string; glow: string; save: { save: string; saved: string } }) {
  return (
    <section aria-labelledby="keep" className="keep-one">
      <div className="shell">
        <h2 id="keep">{w.keep}</h2>
        <p className="keep-first keep-line">{lines[0]}</p>
        <ul>
          {lines.slice(1).map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <SaveCard slug={slug} title={title} lines={lines} note={note} glow={glow} words={save} />
      </div>
    </section>
  );
}

/** Where the three numbers of the task stand on a real screen. Prices as in the lesson about costs. */
export function TaskPicture({ w }: { w: StoryWords["task"] }) {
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

/** The next problem, already on the screen: 16,000 dots, one for every coin that ₹8,000 would buy. */
export function Cliff({ w, eyebrow, title, to, children }: { w: StoryWords["next"]; eyebrow: string; title: string; to: string; children?: ReactNode }) {
  return (
    <section className="cliff">
      <div className="cliff-dots" role="img" aria-label={w.alt} />
      <div className="shell">
        <p className="cliff-set">
          <span>{w.left}</span> <span>{w.coin}</span> <b>{w.many}</b> <em>{w.ask}</em>
        </p>
        <p className="cliff-next">{eyebrow}</p>
        <h2>
          <Link href={to}>{title}</Link>
        </h2>
        {children}
        <span aria-hidden className="btn btn-solid cliff-go">{w.go} →</span>
      </div>
    </section>
  );
}

