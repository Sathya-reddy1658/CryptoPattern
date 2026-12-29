import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { moneyWords, type MoneyWords } from "@/lib/ui/stories/money";
import { walkThrough } from "@/lib/ui/walk";
import { candlePath } from "../kit/frame";
import look from "./looks/money";
import { Back, Fake, Loan, Pay, Pot, Two, Who } from "./money-hands";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

/** Lesson 5. Two people, the same trades, one of them with borrowed money. */
function Money({ w, name, title, intro, parts }: StoryProps & { w: MoneyWords }) {
  const scenes = [
    { set: w.pay.set, art: <><Pay w={w.pay} /><p className="pot-set">{w.pot.set}</p><Pot w={w.pot} /></> },
    { set: w.loan.set, art: <Loan w={w.loan} /> },
    { set: w.fake.set, art: <Fake w={w.fake} /> },
    { set: w.who.set, art: <Who w={w.who} /> },
    { set: w.back.set, art: <Back w={w.back} /> },
  ];
  return (
    <>
      <Look name="money" css={look} />
      <Two w={w.two} name={name} />
      <Receipt title={title} slip={[[w.slip.one, "₹35,000"], [w.slip.two, "−₹19,500"], [w.slip.line]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.safe, "₹81,000"], [w.answer.risk, "₹120–240"], [w.answer.month, "₹1,200"], [w.answer.rest]]} />
    </>
  );
}

const Four = ({ w }: { w: MoneyWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <dl className="four num">
      {w.rows.map(([name, sum]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{sum}</dd>
          <dd>{w.mine}: ______</dd>
        </div>
      ))}
    </dl>
  </figure>
);

const mess = walkThrough([60, 80, 48, 70, 40, 66, 90, 74, 98], 7, 12);
const my = (p: number) => 250 - p * 2.2;
/** A first chart with everything switched on. Lines are averages and bands of these same candles. */
const avg = (n: number, shift = 0) => mess.slice(n).map((_, i) => `${i ? "L" : "M"}${(i + n) * 11} ${(my(mess.slice(i, i + n).reduce((a, c) => a + c.close, 0) / n) + shift).toFixed(1)}`).join("");
const Mess = ({ w }: { w: MoneyWords["next"] }) => (
  <svg viewBox="0 0 610 270" preserveAspectRatio="none" role="img" aria-label={w.alt} className="cliff-mess">
    {[true, false].map((up) => (
      <path key={String(up)} fill={up ? "var(--up)" : "var(--down)"} d={mess.map((c, i) => (c.close >= c.open === up ? candlePath(4 + i * 11, 7, 1.4, { high: my(c.high), low: my(c.low), open: my(c.open), close: my(c.close) }) : "")).join("")} />
    ))}
    {[[3, 0], [6, 0], [10, 0], [16, 0], [6, 34], [6, -34], [10, 52], [10, -52]].map(([n, s]) => (
      <path key={`${n} ${s}`} d={avg(n, s)} fill="none" stroke={s ? "#a9b6f0" : "#ffc53d"} strokeOpacity={0.75} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    ))}
    {[40, 85, 130, 170, 215].map((y) => (
      <path key={y} d={`M0 ${y}H610`} stroke="#fff" strokeOpacity={0.35} strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
    ))}
  </svg>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = moneyWords(locale);
  return { body: <Money w={w} {...p} />, keep: w.keep, task: <Four w={w.task} />, next: { ...w.next, art: <Mess w={w.next} /> } };
}
