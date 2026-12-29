import type { Locale } from "@/lib/contracts";
import { planWords, type PlanWords } from "@/lib/ui/stories/plan";
import { signed } from "./hands";
import look from "./looks/plan";
import { Told, type Story, type StoryProps } from "./parts";
import { FourEnds, Habits, InOrder, InParts, SellNow } from "./plan-hands";

const Five = ({ w, names }: { w: PlanWords["task"]; names: string[] }) => (
  <figure className="task-look five">
    <figcaption>{w.look}</figcaption>
    {[...names].reverse().map((n) => (
      <p key={n}>
        {n} <b>₹________</b>
      </p>
    ))}
  </figure>
);

/** What is left of ₹50,000 after eleven losses, at 1% and at 10% a trade. */
const Eleven = ({ alt }: { alt: string }) => {
  const left = (risk: number) => Array.from({ length: 12 }, (_, i) => `${20 + i * 52},${230 - 200 * (1 - risk) ** i}`).join(" ");
  return (
    <div className="cliff-plot">
      <svg viewBox="0 0 620 240" preserveAspectRatio="none" role="img" aria-label={alt} className="plot">
        <polyline points={left(0.01)} fill="none" stroke="var(--gold)" strokeWidth={4} vectorEffect="non-scaling-stroke" />
        <polyline points={left(0.1)} fill="none" stroke="var(--down)" strokeWidth={4} vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
};

/** Lesson 16. The reader is right, loses money, and then decides all five prices before the trade. */
export default function story(locale: Locale, props: StoryProps): Story {
  const w = planWords(locale);
  const p = w.prices;
  const at = (stops: number) => signed(stops * (p.entry - p.stop) * p.coins - 30);
  return {
    body: (
      <Told
        {...props}
        look={["plan", look]}
        words={w}
        open={<SellNow w={w.open} p={p} name={props.name} />}
        slip={[[w.slip.high, at(1.9)], [w.slip.low, at(-0.7)], [w.slip.rest]]}
        scenes={[
          { set: w.order.set, art: <InOrder w={w.order} p={p} /> },
          { set: w.parts.set, art: <InParts w={w.parts} p={p} /> },
          { set: w.ends.set, art: <FourEnds w={w.ends} p={p} /> },
          { set: w.habits.set, art: <Habits w={w.habits} p={p} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.stop, w.answer.stopSay], [w.answer.win, w.answer.winSay], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Five w={w.task} names={w.order.names} />,
    next: { ...w.next, art: <Eleven alt={w.next.alt} /> },
  };
}
