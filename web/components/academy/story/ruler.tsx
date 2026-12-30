import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { rulerWords, type RulerWords } from "@/lib/ui/stories/ruler";
import { Dot, Plot, swings } from "./bars";
import look from "./looks/ruler";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";
import { After, Cheats, Day, Hope, Steep, Third } from "./ruler-hands";

/** Lesson 13. The ruler agrees with any hope, so the rule has to come before the line. */
function Ruler({ w, name, title, intro, parts }: StoryProps & { w: RulerWords }) {
  const scenes = [
    { set: w.third.set, art: <Third w={w.third} /> },
    { set: w.day.set, art: <Day w={w.day} of={{ low: w.low, second: w.second, last: w.last, turns: w.turns }} /> },
    { set: w.steep.set, art: <Steep w={w.steep} /> },
    { set: w.cheat.set, art: <Cheats w={w.cheat} /> },
    { set: w.after.set, art: <After w={w.after} /> },
  ];
  return (
    <>
      <Look name="ruler" css={look} />
      <Hope w={w.hope} name={name} />
      <Receipt title={title} slip={[[w.slip.hope, w.slip.hopeSay], [w.slip.line, w.slip.lineSay], [w.slip.rest]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.two, w.answer.twoSay], [w.answer.three, w.answer.threeSay], [w.answer.rest]]} />
    </>
  );
}

const Sheet = ({ w }: { w: RulerWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <svg viewBox="0 0 380 150" aria-hidden className="task-line">
      <path d="M20 128L180 92" stroke="var(--gold)" strokeWidth={4} />
      <path d="M180 92L360 51.5" stroke="var(--gold)" strokeWidth={4} strokeDasharray="8 7" />
      <circle cx={20} cy={128} r={8} fill="#f6f1e8" />
      <circle cx={180} cy={92} r={8} fill="#f6f1e8" />
      <circle cx={360} cy={51.5} r={9} fill="none" stroke="#f6f1e8" strokeWidth={3} />
    </svg>
    {[w.now, w.per, w.then].map((t) => (
      <p key={t}>
        {t}: <b>________</b>
      </p>
    ))}
    <p className="note">{w.note}</p>
  </figure>
);

const Dots = ({ alt }: { alt: string }) => {
  const july = real("symmetrical-triangle", "failed", 17, 58);
  return (
    <div className="cliff-plot">
      <Plot of={july} alt={alt} front={(at) => swings(july, 3).map((s) => <Dot key={s.at} x={at.x(s.at)} y={at.y(s.price) + (s.peak ? -12 : 12)} ink="var(--gold)" />)} />
    </div>
  );
};

export default function story(locale: Locale, p: StoryProps): Story {
  const w = rulerWords(locale);
  return { body: <Ruler w={w} {...p} />, keep: w.keep, task: <Sheet w={w.task} />, next: { ...w.next, art: <Dots alt={w.next.alt} /> } };
}
