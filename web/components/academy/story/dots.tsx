import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { dotWords, type DotWords } from "@/lib/ui/stories/dots";
import { walkThrough } from "@/lib/ui/walk";
import { averageOf, Dot, lineOf, Plot, Rule } from "./bars";
import { FogOver, Neighbours, RealShift, Shape, StopBelow, Top } from "./dots-hands";
import look from "./looks/dots";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

/** Lesson 14. The reader waits 20 hours for a top, and finds out what a late dot is good for. */
function Dots({ w, name, title, intro, parts }: StoryProps & { w: DotWords }) {
  // 14 to 27 July 2026. Valleys at 20 and 37, peaks at 44 and 60, the close below at 66, the way back at 76.
  const july = real("symmetrical-triangle", "failed");
  const scenes = [
    { set: w.shape.set, art: <Shape w={w.shape} /> },
    { set: w.fog.set, art: <FogOver w={w.fog} candles={july} /> },
    { set: w.real.set, art: <RealShift w={w.real} candles={july.slice(16)} at={[4, 21, 28, 44, 50, 60]} /> },
    { set: w.stop.set, art: <StopBelow w={w.stop} /> },
    { set: w.rule.set, art: <Neighbours w={w.rule} candles={july} /> },
  ];
  return (
    <>
      <Look name="dots" css={look} />
      <Top w={w.top} name={name} candles={july.slice(24, 50)} peak={20} />
      <Receipt title={title} slip={[[w.slip.top, "$66,956"], [w.slip.when, w.slip.late], [w.slip.rest]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.up, w.shape.names.up], [w.answer.down, w.shape.names.down], [w.answer.other, w.shape.names.none], [w.answer.rest]]} />
    </>
  );
}

const three = walkThrough([60, 72, 64, 77, 68, 82, 73, 80], 5, 4);
const Sheet = ({ w }: { w: DotWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <div aria-hidden>
      <Plot of={three} tall={200} alt="" front={(at) => [4, 14, 24].flatMap((i) => [<Dot key={i} x={at.x(i)} y={at.y(three[i].high) - 10} ink="var(--gold)" />, <Dot key={-i} x={at.x(i + 5)} y={at.y(three[i + 5].low) + 10} />])} />
    </div>
    <p>
      <b>{w.peaks}</b>
    </p>
    <p>
      <b>{w.valleys}</b>
    </p>
  </figure>
);

const turn = walkThrough([84, 78, 80, 70, 73, 62, 74, 71, 82, 79, 90], 5, 19);
const Late = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <Plot of={turn} alt={alt} front={({ x, y }) => <Rule d={lineOf(averageOf(turn, 20).map(y), (i) => x(i + 19))} />} />
  </div>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = dotWords(locale);
  return { body: <Dots w={w} {...p} />, keep: w.keep, task: <Sheet w={w.task} />, next: { ...w.next, art: <Late alt={w.next.alt} /> } };
}
