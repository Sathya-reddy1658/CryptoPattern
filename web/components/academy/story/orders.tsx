import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { orderWords, type OrderWords } from "@/lib/ui/stories/orders";
import look from "./looks/orders";
import { Blink, Drip, Gap, Slow, Three, Ticket } from "./orders-hands";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

/** Lesson 4. One second, ₹60 gone, then the same second slowly. */
function Orders({ w, name, title, intro, parts }: StoryProps & { w: OrderWords }) {
  const scenes = [
    { set: w.slow.set, art: <Slow w={w.slow} /> },
    { set: w.three.set, art: <Three w={w.three} /> },
    { set: w.gap.set, art: <Gap w={w.gap} /> },
    { set: w.ticket.set, art: <Ticket w={w.ticket} /> },
    { set: w.drip.set, art: <Drip w={w.drip} /> },
  ];
  return (
    <>
      <Look name="orders" css={look} />
      <Blink w={w.blink} name={name} />
      <Receipt title={title} slip={[[w.slip.in, "₹10,000"], [w.slip.out, "₹9,940"], [w.slip.open]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.gap, "₹40"], [w.answer.fees, "₹20"], [w.answer.carry]]} />
    </>
  );
}

const OrderScreen = ({ w }: { w: OrderWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <div className="order-screen num">
      <p className="order-tabs">
        {w.tabs.map((t, i) => (
          <span key={t} data-on={i === 2 || undefined}>
            {t}
          </span>
        ))}
      </p>
      <p>
        {w.when} <b>₹95</b>
      </p>
      <p>
        {w.at} <b>?</b>
      </p>
      <ul>
        <li>{w.any}</li>
        <li>{w.lim}</li>
      </ul>
    </div>
    <p className="note">{w.note}</p>
  </figure>
);

const Rent = ({ w }: { w: OrderWords["next"] }) => (
  <div className="cliff-rent num" role="img" aria-label={w.alt}>
    <p aria-hidden>{w.rent}</p>
    <p aria-hidden>{w.trade}</p>
  </div>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = orderWords(locale);
  return { body: <Orders w={w} {...p} />, keep: w.keep, task: <OrderScreen w={w.task} />, next: { ...w.next, art: <Rent w={w.next} /> } };
}
