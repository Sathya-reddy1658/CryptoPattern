import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { setupWords, type SetupWords } from "@/lib/ui/stories/setup";
import look from "./looks/setup";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";
import { Alert, Clock, Early, Live, Noodles, Scale, Seven } from "./setup-hands";

/** Lesson 6. A perfect candle with forty minutes left on the clock. */
function Setup({ w, name, title, intro, parts }: StoryProps & { w: SetupWords }) {
  const scenes = [
    { set: w.noodles.set, art: <Noodles w={w.noodles} /> },
    { set: w.seven.set, art: <Seven w={w.seven} /> },
    { set: w.clock.set, art: <Clock w={w.clock} line={w.live.line} /> },
    { set: w.scale.set, art: <Scale w={w.scale} /> },
    { set: w.early.set, art: <Early w={w.early} /> },
    { set: w.alert.set, art: <Alert w={w.alert} /> },
  ];
  return (
    <>
      <Look name="setup" css={look} />
      <Live w={w.live} name={name} />
      <Receipt title={title} slip={[[w.slip.at, w.slip.rumour], [w.slip.done, w.slip.fact], [w.slip.line]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.buy, "−₹345"], [w.answer.wait, "₹0"], [w.answer.rest]]} />
    </>
  );
}

const Tick = ({ w }: { w: SetupWords }) => (
  <figure className="task-look">
    <figcaption>{w.task.look}</figcaption>
    <ul className="tick">
      {[...w.seven.steps.map((s) => s[0]), w.task.bell].map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ul>
  </figure>
);

/** The real candle of 4 June 2026, true to scale. */
const June = ({ alt }: { alt: string }) => (
  <svg viewBox="0 0 90 330" role="img" aria-label={alt} className="cliff-june">
    <path d="M45 10V326" stroke="var(--up)" strokeWidth={5} />
    <rect x={8} y={28} width={74} height={22} fill="var(--up)" />
  </svg>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = setupWords(locale);
  return { body: <Setup w={w} {...p} />, keep: w.keep, task: <Tick w={w} />, next: { ...w.next, art: <June alt={w.next.alt} /> } };
}
