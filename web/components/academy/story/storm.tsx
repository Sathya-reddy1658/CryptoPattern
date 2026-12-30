import type { Locale } from "@/lib/contracts";
import { stormWords, type StormWords } from "@/lib/ui/stories/storm";
import { walkThrough } from "@/lib/ui/walk";
import facts from "@/study/course-facts.json";
import { Plot } from "./bars";
import look from "./looks/storm";
import { Told, type Story, type StoryProps } from "./parts";
import { DayBefore, Evening, FirstBuyer, FourHours, FourPeople, SixCandles, TwoTraps } from "./storm-hands";

const Wall = ({ w }: { w: StormWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    {w.rows.map((r) => (
      <p key={r}>
        {r}: <b>____________</b>
      </p>
    ))}
    <p>
      <b>{w.now}</b>
    </p>
  </figure>
);

const old = walkThrough([100, 96, 107, 103, 99, 111, 106, 101, 114, 108], 5, 24);
const Magic = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <Plot of={old} alt={alt} back={({ x }) => [5, 20, 35].map((i) => <rect key={i} x={x(i) - 6} width={x(5) - x(0) + 12} height={320} fill="var(--gold)" fillOpacity={0.2} />)} />
  </div>
);

/** Lesson 28. Four hours in which Bitcoin fell 21% and rose 46%, and the day before that. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = stormWords(locale);
  const share = (v: number) => `${(v * 100).toFixed(1).replace(".0", "")}%`;
  return {
    body: (
      <Told
        {...p}
        look={["storm", look]}
        words={w}
        open={<FourHours w={w.open} name={p.name} />}
        slip={[[w.slip.a, share(facts.news.typicalRange4h)], [w.slip.b, share(facts.news.biggestCandle.range)], [w.slip.rest]]}
        scenes={[
          { set: w.knock.set, art: <DayBefore w={w.knock} /> },
          { set: w.look.set, art: <SixCandles w={w.look} /> },
          { set: w.stop.set, art: <FirstBuyer w={w.stop} /> },
          { set: w.four.set, art: <FourPeople w={w.four} /> },
          { set: w.clock.set, art: <Evening w={w.clock} /> },
          { set: w.traps.set, art: <TwoTraps w={w.traps} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, w.answer.as], [w.answer.b, w.answer.bs], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Wall w={w.task} />,
    next: { ...w.next, art: <Magic alt={w.next.alt} /> },
  };
}
