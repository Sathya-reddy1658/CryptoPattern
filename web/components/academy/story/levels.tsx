import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { levelWords, type LevelWords } from "@/lib/ui/stories/levels";
import { walkThrough } from "@/lib/ui/walk";
import facts from "@/study/lesson-facts.json";
import { failed as trade } from "@/study/examples/double-top.json";
import { Bars, scaleY } from "./bars";
import { Aim, Boxes, FakeBreak, Flip, People, Thick } from "./levels-hands";
import look from "./looks/levels";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

/** Lesson 11. You draw a thin line, the real price misses it, and the line has to grow. */
function Levels({ w, name, title, intro, parts }: StoryProps & { w: LevelWords }) {
  // 23 to 28 July 2026. The turns of 24 and 27 July stand at 7 and 25.
  const july = real("double-top", "failed", 13, 42);
  const normal = july.reduce((sum, c) => sum + c.high - c.low, 0) / july.length;
  const scenes = [
    { set: w.zone.set, art: <Thick w={w.zone} candles={july} turns={[7, 25]} normal={normal} /> },
    { set: w.boxes.set, art: <Boxes w={w.boxes} /> },
    { set: w.people.set, art: <People w={w.people} /> },
    // 26 to 29 July 2026: the close under the old low stands at 11, the candle that reaches the stop at 18.
    { set: w.fake.set, art: <FakeBreak w={w.fake} candles={real("double-top", "failed", 32, 50)} from={11} out={18} entry={trade.entry} stop={trade.stop} line={trade.line} cost={facts.settings.costs} /> },
    { set: w.flip.set, art: <Flip w={w.flip} /> },
  ];
  return (
    <>
      <Look name="levels" css={look} />
      <Aim w={w.aim} name={name} candles={july} turn={25} />
      <Receipt title={title} slip={[[w.slip.one, "$65,809"], [w.slip.two, "$65,745"], [w.slip.line]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.thick, w.answer.half], [w.answer.many, w.answer.few], [w.answer.rest]]} />
    </>
  );
}

const old = walkThrough([60, 48, 58, 47.6, 57.4, 49, 58.2], 4, 9);
const oy = scaleY(45, 61, 180);
const Cover = ({ w }: { w: LevelWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <svg viewBox="0 0 380 180" aria-hidden className="cover">
      <rect y={oy(59)} width={380} height={oy(57) - oy(59)} fill="var(--gold)" fillOpacity={0.3} />
      <rect y={oy(49)} width={380} height={oy(47)-oy(49)} fill="var(--gold)" fillOpacity={0.3} />
      <Bars of={old} x={(i) => 8 + i * 15} y={oy} w={9} wick={1.6} />
      <rect x={196} width={184} height={180} fill="#1b1f2e" fillOpacity={0.96} />
    </svg>
    <p>
      <b>{w.yes}</b> ____ <b>{w.no}</b> ____
    </p>
    <p className="note">{w.note}</p>
  </figure>
);

const maybe = walkThrough([60, 72, 63, 76, 60, 70, 58, 74, 62, 71], 4, 21);
const my = scaleY(54, 79, 260);
const Friends = ({ w }: { w: LevelWords["next"] }) => (
  <div className="friends">
    <p aria-hidden>
      {w.says.map((s) => (
        <b key={s}>{s}</b>
      ))}
    </p>
    <svg viewBox="0 0 620 260" preserveAspectRatio="none" role="img" aria-label={w.alt}>
      <Bars of={maybe} x={(i) => 10 + i * (600 / maybe.length)} y={my} w={10} wick={1.8} />
    </svg>
  </div>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = levelWords(locale);
  return { body: <Levels w={w} {...p} />, keep: w.keep, task: <Cover w={w.task} />, next: { ...w.next, art: <Friends w={w.next} /> } };
}
