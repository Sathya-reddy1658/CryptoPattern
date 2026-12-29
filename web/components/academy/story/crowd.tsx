import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { crowdWords, type CrowdWords } from "@/lib/ui/stories/crowd";
import facts from "@/study/lesson-facts.json";
import Book from "../kit/book";
import Clock from "../kit/clock";
import { Habits, Room, Self, Young } from "./crowd-hands";
import { End } from "./hands";
import look from "./looks/crowd";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

const share = facts.BTCUSDT.tradedValueShareByUtcSlot;
/** Four-hour blocks of the study, named in India time. */
const slices = ([["0", 5.5, "5:30 - 9:30 am"], ["4", 9.5, "9:30 am - 1:30 pm"], ["8", 13.5, "1:30 - 5:30 pm"], ["12", 17.5, "5:30 - 9:30 pm"], ["16", 21.5, "9:30 pm - 1:30 am"], ["20", 1.5, "1:30 - 5:30 am"]] as const).map(([slot, from, time]) => ({
  from,
  to: (from + 4) % 24,
  share: share[slot],
  name: `${time}: ${(share[slot] * 100).toFixed(1)}%`,
}));

/** Lesson 10. Twin candles, and a light on who stands behind them. */
function Crowd({ w, name, title, intro, parts }: StoryProps & { w: CrowdWords }) {
  const b = w.book;
  const scenes = [
    {
      set: w.clock.set,
      art: (
        <figure className="kit-one">
          <Clock d={{ kit: "clock", slices, words: { now: w.clock.now, india: w.clock.india } }} beat={0} alt={w.clock.alt} />
          <p className="note">{w.clock.tag}</p>
          <End end={w.clock.end} why={w.clock.why} />
        </figure>
      ),
    },
    { set: w.read.set, art: <Habits w={w.read} /> },
    { set: w.fake.set, art: <><Self w={w.fake} /><Young w={w.half} /></> },
    {
      set: b.set,
      art: (
        <figure className="kit-one">
          <Book d={{ kit: "book", rows: [{ price: 100, coins: 100 }, { price: 104, coins: 100 }, { price: 112, coins: 250 }], grip: { label: b.want, min: 5, max: 450, step: 5, start: 5, show: b.coins }, words: { last: b.last, pay: b.pay, each: b.each, left: b.left } }} beat={0} alt={b.alt} />
          <p className="note">{b.tag}</p>
          <End end={b.end} why={b.why} />
        </figure>
      ),
    },
  ];
  return (
    <>
      <Look name="crowd" css={look} />
      <Room w={w.room} name={name} />
      <Receipt title={title} slip={[[w.slip.a, "₹90,00,000"], [w.slip.b, "₹4,00,000"], [w.slip.line]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.every, w.answer.both], [w.answer.rest]]} />
    </>
  );
}

const Tallest = ({ w }: { w: CrowdWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <svg viewBox="0 0 320 130" aria-hidden className="tallest">
      {[30, 42, 26, 38, 34, 120, 52, 44, 36, 40, 31].map((v, i) => (
        <rect key={i} x={i * 29} y={130 - v} width={20} height={v} fill={i === 5 ? "var(--gold)" : i > 5 ? "#f6f1e8" : "#565c70"} />
      ))}
    </svg>
    <ul>
      <li>{w.a}: ______</li>
      <li>{w.b}: ______</li>
    </ul>
    <p className="note">{w.note}</p>
  </figure>
);

const Third = ({ alt }: { alt: string }) => (
  <svg viewBox="0 0 620 260" preserveAspectRatio="none" role="img" aria-label={alt} className="cliff-third">
    <path d="M0 222H620" stroke="var(--gold)" strokeWidth={2} strokeDasharray="8 7" vectorEffect="non-scaling-stroke" />
    <path d="M0 60L36 84 58 72 96 140 118 128 150 220 176 168 198 182 236 88 262 104 292 62 330 118 352 104 392 220 418 160 440 176 474 96 498 112 520 84 556 150 574 138 604 218" stroke="#f6f1e8" fill="none" strokeWidth={4} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
  </svg>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = crowdWords(locale);
  return { body: <Crowd w={w} {...p} />, keep: w.keep, task: <Tallest w={w.task} />, next: { ...w.next, art: <Third alt={w.next.alt} /> } };
}
