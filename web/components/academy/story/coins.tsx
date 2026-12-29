import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { coinWords, type CoinWords } from "@/lib/ui/stories/coins";
import { Boxes, Chat, Drop, Reply, Size, Stable, Swap, Unlock } from "./coins-hands";
import look from "./looks/coins";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

/** Lesson 2. A cousin's message, everything that is wrong with it, and your answer. */
function Coins({ w, name, title, intro, parts }: StoryProps & { w: CoinWords }) {
  const [boxes, trap, supply, uses, breaks, falls] = parts;
  const scenes = [
    { part: boxes, set: w.boxes.set, art: <Boxes w={w.boxes} /> },
    { part: trap, set: w.size.set, art: <Size w={w.size} /> },
    { part: supply, set: w.unlock.set, art: <Unlock w={w.unlock} /> },
    { part: uses, set: w.swap.set, art: <Swap w={w.swap} /> },
    { part: breaks, set: w.stable.set, art: <Stable w={w.stable} /> },
    { part: falls, set: w.drop.set, art: <Drop w={w.drop} /> },
  ];
  return (
    <>
      <Look name="coins" css={look} />
      <Chat w={w.chat} name={name} />
      <Receipt title={title} slip={[[w.slip.left, "₹8,000"], [w.slip.coins, "16,000"], [w.slip.open]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ part, set, art }) => (
        <Scene key={part.id} part={part} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Reply w={w.reply} who={w.chat.who} />
      <Answer line={w.answer.line} slip={[[w.answer.now, "₹5,000 crore"], [w.answer.need, "₹10 lakh crore"], [w.answer.carry]]} />
    </>
  );
}

/** The four numbers of the task, laid out as on a coin's page. */
const CoinPage = ({ w }: { w: CoinWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <dl className="coin-page num">
      {w.rows.map(([name, value, note], i) => (
        <div key={name} data-main={i === 1 || undefined}>
          <dt>{name}</dt>
          <dd>{value}</dd>
          <dd>{note}</dd>
        </div>
      ))}
    </dl>
    <p>{w.note}</p>
  </figure>
);

const Paused = ({ w }: { w: CoinWords["next"] }) => (
  <div className="cliff-paused num" role="img" aria-label={w.alt}>
    <div aria-hidden>
      <p>{w.balance}</p>
      <b>₹8,000</b>
      <span>
        {w.button} · {w.paused}
      </span>
    </div>
  </div>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = coinWords(locale);
  return {
    body: <Coins w={w} {...p} />,
    keep: w.keep,
    task: <CoinPage w={w.task} />,
    next: { art: <Paused w={w.next} />, lines: w.next.lines, big: w.next.big, ask: w.next.ask, go: w.next.go },
  };
}
