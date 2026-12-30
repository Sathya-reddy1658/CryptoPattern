import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { betWords } from "@/lib/ui/stories/bet";
import { fill } from "@/lib/ui/fill";
import { calmWords, type CalmWords } from "@/lib/ui/stories/calm";
import { walkThrough } from "@/lib/ui/walk";
import course from "@/study/course-facts.json";
import { failed as trade } from "@/study/examples/ma-cross-50-200.json";
import facts from "@/study/lesson-facts.json";
import { Plot, Rule } from "./bars";
import { lateBy } from "./calm-data";
import { Crosses, Filter, LateLine, OneSum, WaitForIt, WhichSide } from "./calm-hands";
import look from "./looks/calm";
import { Told, type Story, type StoryProps } from "./parts";
import { RunTrade } from "./trade";

const Tally = ({ w }: { w: CalmWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <p>
      {w.all}: <b>________</b>
    </p>
    <p>
      {w.good}: <b>________</b>
    </p>
    <p className="note">{w.note}</p>
  </figure>
);

const trip = walkThrough([100, 98.6, 104, 102.6, 108.4, 105, 106, 100.4, 101.6, 96.6], 4, 8);
const Trip = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <Plot of={trip} alt={alt} front={({ y }) => <Rule d={`M0 ${y(100)}H620`} dashed />} />
  </div>
);

/** Lesson 15. The reader waits for a slow line, and finds out what slow is good for. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = calmWords(locale);
  const counts = [course.averages["BTC 4h, 20"], course.averages["BTC 1d, 200"]].map((a): [number, number] => [a.crossedBack, a.checked]);
  const scenes = [
    { set: w.sum.set, art: <OneSum w={w.sum} /> },
    { set: w.late.set, art: <LateLine w={w.late} /> },
    { set: w.use.set, art: <WhichSide w={w.use} /> },
    { set: w.cross.set, art: <Crosses w={w.cross} counts={counts} /> },
    // 12 to 17 August 2026. The cross stands at 11, the candle that reaches the stop at 29.
    { set: w.death.set, art: <RunTrade w={w.death} candles={real("ma-cross-50-200", "failed", 9, 38)} from={11} out={29} entry={trade.entry} stop={trade.stop} exit={trade.exit} short={betWords(locale)} amount={20_000} cost={facts.settings.costs} /> },
    { set: w.filter.set, art: <Filter w={w.filter} /> },
  ];
  return {
    body: (
      <Told
        {...p}
        look={["calm", look]}
        words={w}
        open={<WaitForIt w={w.open} name={p.name} />}
        slip={[[w.slip.price, fill(w.slip.ago, { n: lateBy(30) })], [w.slip.line, w.slip.now], [w.slip.rest]]}
        scenes={scenes}
        answer={{ line: w.answer.line, slip: [[w.answer.good, w.answer.goodSay], [w.answer.bad, w.answer.badSay], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Tally w={w.task} />,
    next: { ...w.next, art: <Trip alt={w.next.alt} /> },
  };
}
