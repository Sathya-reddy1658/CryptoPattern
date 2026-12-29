import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { days, real } from "@/lib/ui/boards/pieces";
import { frameWords, type FrameWords } from "@/lib/ui/stories/frames";
import { walkThrough } from "@/lib/ui/walk";
import facts from "@/study/lesson-facts.json";
import { Bars, scaleY } from "./bars";
import { Bill, Cost, Day, More, Nerves, Zoom } from "./frames-hands";
import look from "./looks/frames";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

/** Lesson 9. An argument between two people who are both right, and the bill for looking too closely. */
function Frames({ w, name, title, intro, parts }: StoryProps & { w: FrameWords }) {
  // 7 to 20 August 2026: 84 candles of 4 hours are the same prices as 14 candles of a day.
  const small = real("rounding-bottom", "worked", 5, 88);
  const { "1d": day, "4h": four } = facts.BTCUSDT.medianRange;
  const scenes = [
    { set: w.cost.set, art: <><Cost w={w.cost} range={[day * 100, four * 100]} cost={facts.settings.costs * 100} /><Bill w={w.bill} /></> },
    { set: w.day.set, art: <Day w={w.day} /> },
    { set: w.more.set, art: <More w={w.more} /> },
    { set: w.ask.set, art: <Nerves w={w.ask} sets={[days(small), small]} /> },
  ];
  return (
    <>
      <Look name="frames" css={look} />
      <Zoom w={w.zoom} name={name} />
      <Receipt title={title} slip={[[w.slip.bill, "₹5,400"], [w.slip.line]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.big, w.cost.picks[0]], [w.answer.small, w.cost.picks[1]], [w.answer.rest]]} />
    </>
  );
}

const TwoOnPaper = ({ w, picks }: { w: FrameWords["task"]; picks: string[] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <dl className="paper num">
      <div>
        <dt>{w.big}</dt>
        <dd>{picks[0]}</dd>
      </div>
      <div>
        <dt>{w.small}</dt>
        <dd>{picks[1]}</dd>
      </div>
    </dl>
    <p>
      {w.gone}{" "}
      {w.list.map((x) => (
        <s key={x}>{x}</s>
      ))}
    </p>
  </figure>
);

const before = walkThrough([60, 66, 61, 67, 62, 66.5, 63, 66], 3, 6);
const jump = [...before, { open: 66, high: 84, low: 65.4, close: 82.6 }];
const jy = scaleY(56, 86, 210);
const Empty = ({ alt }: { alt: string }) => (
  <svg viewBox="0 0 620 270" preserveAspectRatio="none" role="img" aria-label={alt} className="cliff-empty">
    <Bars of={jump} x={(i) => 16 + i * 27.4} y={jy} w={18} wick={2.4} />
    <path d={jump.map((_, i) => `M${7 + i * 27.4} 270v${i === jump.length - 1 ? -5 : -14 - ((i * 37) % 23)}h18V270Z`).join("")} fill="#7d8296" />
  </svg>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = frameWords(locale);
  return { body: <Frames w={w} {...p} />, keep: w.keep, task: <TwoOnPaper w={w.task} picks={w.cost.picks} />, next: { ...w.next, art: <Empty alt={w.next.alt} /> } };
}
