import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { shapeWords, type ShapeWords } from "@/lib/ui/stories/shapes";
import { getStudy } from "@/lib/ui/study";
import look from "./looks/shapes";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";
import { Check, July, One, Pair, Single, Test, Three, Twin, Worked } from "./shapes-hands";

/** Lesson 8. One candle, and everything that decides its meaning stands outside of it. */
function Shapes({ w, name, title, intro, parts }: StoryProps & { w: ShapeWords }) {
  // 14 to 28 July 2026. The hammer is the candle of 17 July, the hanging man the one of 27 July.
  const july = [...real("symmetrical-triangle", "failed", 6), ...real("double-top", "failed", 40, 43)];
  const study = getStudy("hammer-4h");
  if (!study) throw new Error("study/results/hammer-4h.json is missing");
  const n = study.sampleSize;
  const scenes = [
    { set: w.twin.set, art: <><Twin w={w.twin} /><July w={w.july} names={w.twin.names} candles={july} at={[14, 71]} /></> },
    { set: w.single.set, art: <Single w={w.single} /> },
    { set: w.two.set, art: <Pair w={w.two} /> },
    { set: w.three.set, art: <Three w={w.three} /> },
    { set: w.check.set, art: <Check w={w.check} /> },
    { set: w.worked.set, art: <Worked w={w.worked} /> },
    { set: w.test.set, art: <Test w={w.test} total={n} worked={[Math.round(n * study.successRate), Math.round(n * (study.chanceRate ?? 0))]} /> },
  ];
  return (
    <>
      <Look name="shapes" css={look} />
      <One w={w.one} name={name} />
      <Receipt title={title} slip={[[w.slip.fall, w.twin.names[0]], [w.slip.rise, w.twin.names[1]], [w.slip.line]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.fall, w.twin.names[0]], [w.answer.rise, w.twin.names[1]], [w.answer.rest]]} />
    </>
  );
}

const Left = ({ w }: { w: ShapeWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <div className="left-two">
      {w.rows.map(([when, name], i) => (
        <div key={name}>
          <svg viewBox="0 0 120 100" aria-hidden>
            <path d={i ? "M4 94L62 26" : "M4 6L62 40"} stroke={i ? "var(--up)" : "var(--down)"} strokeWidth={4} />
            <path d="M88 24V88" stroke="#f6f1e8" strokeWidth={4} />
            <rect x={74} y={26} width={28} height={14} fill="#f6f1e8" />
          </svg>
          <p>
            {when}: <b>{name}</b>
          </p>
        </div>
      ))}
    </div>
    <p>{w.next}</p>
  </figure>
);

const Split = ({ alt }: { alt: string }) => (
  <svg viewBox="0 0 620 260" preserveAspectRatio="none" role="img" aria-label={alt} className="cliff-split">
    <path d="M0 40L60 62 100 48 160 104 210 88 262 150 310 140 372 206 420 190 480 236 540 222 620 252" stroke="var(--down)" fill="none" strokeWidth={4} vectorEffect="non-scaling-stroke" />
    <path d="M0 244L70 226 120 236 190 180 240 194 300 132 352 146 420 86 470 98 540 40 580 52 620 14" stroke="var(--up)" fill="none" strokeWidth={4} vectorEffect="non-scaling-stroke" />
  </svg>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = shapeWords(locale);
  return { body: <Shapes w={w} {...p} />, keep: w.keep, task: <Left w={w.task} />, next: { ...w.next, art: <Split alt={w.next.alt} /> } };
}
