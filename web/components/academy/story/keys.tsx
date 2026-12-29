import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { keyWords, type KeyWords } from "@/lib/ui/stories/keys";
import { End } from "./hands";
import { Case, Fail, Fee, Locks, Seed, Send, Split } from "./keys-hands";
import look from "./looks/keys";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

const Stamp = ({ w }: { w: KeyWords["stamp"] }) => (
  <figure className="stamp">
    <div role="img" aria-label={w.alt}>
      <p>✓ {w.yes}</p>
      {w.no.map((n) => (
        <s key={n}>{n}</s>
      ))}
    </div>
    <End end={w.end} why={w.why} />
  </figure>
);

/** Lesson 3. A case: the money is on the screen, and somebody else has it. */
function Keys({ w, name, title, intro, parts }: StoryProps & { w: KeyWords }) {
  const scenes = [
    { set: w.fail.set, art: <Fail w={w.fail} /> },
    { set: w.split.set, art: <Split w={w.split} /> },
    { set: w.seed.set, art: <Seed w={w.seed} /> },
    { set: w.locks.set, art: <Locks w={w.locks} /> },
    { set: w.send.set, art: <><Send w={w.send} /><Fee w={w.fee} /></> },
    { set: w.stamp.set, art: <Stamp w={w.stamp} /> },
  ];
  return (
    <>
      <Look name="keys" css={look} />
      <Case w={w.case} name={name} />
      <Receipt title={title} slip={[[w.slip.screen, "₹8,000"], [w.slip.hand, "₹0"], [w.slip.real]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.app, "₹15,000"], [w.answer.key, "₹35,000"], [w.answer.test]]} />
    </>
  );
}

const TaskPath = ({ w }: { w: KeyWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <ol className="path">
      {w.path.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ol>
    <p className="path-sum">
      {w.stop} <b>₹ ______</b>
      <small>{w.note}</small>
    </p>
  </figure>
);

const Flat = ({ w }: { w: KeyWords["next"] }) => (
  <div className="cliff-flat num" role="img" aria-label={w.alt}>
    <b aria-hidden>₹10,000</b>
    <i aria-hidden />
    <b aria-hidden>₹9,940</b>
  </div>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = keyWords(locale);
  return { body: <Keys w={w} {...p} />, keep: w.keep, task: <TaskPath w={w.task} />, next: { ...w.next, art: <Flat w={w.next} /> } };
}
