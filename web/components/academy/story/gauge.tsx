import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { gaugeWords, type GaugeWords } from "@/lib/ui/stories/gauge";
import { triesWords } from "@/lib/ui/stories/tries";
import { walkThrough } from "@/lib/ui/walk";
import { failed as trade } from "@/study/examples/rsi-30-70.json";
import facts from "@/study/lesson-facts.json";
import { Plot, Rule } from "./bars";
import { CleanUp, OneSum, OneWitness, RoomForStop, SellSignal, TwoJobs, TwoSignals } from "./gauge-hands";
import look from "./looks/gauge";
import { Told, type Story, type StoryProps } from "./parts";
import { testedCases } from "./tested";

const Bare = ({ w }: { w: GaugeWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <p>
      {w.row}: <b>____________________</b>
    </p>
  </figure>
);

const taken = walkThrough([216, 201, 211, 203, 208, 196.5, 214, 211, 230], 4, 8);
const Taken = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <Plot of={taken} alt={alt} front={({ y }) => <Rule d={`M0 ${y(199)}H620`} ink="var(--down)" dashed />} />
  </div>
);

/** Lesson 23. A real signal of a famous gauge loses money, and the reader looks inside the gauge. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = gaugeWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["gauge", look]}
        words={w}
        // The signal stands at 20 in the study's candles, the stop at 28.
        open={<SellSignal w={w.open} name={p.name} candles={real("rsi-30-70", "failed", 2, 31)} from={18} out={26} entry={trade.entry} exit={trade.exit} cost={facts.settings.costs} />}
        slip={[[w.slip.a, w.slip.as], [w.slip.b, "−₹506"], [w.slip.rest]]}
        scenes={[
          { set: w.common.set, art: <OneWitness w={w.common} /> },
          { set: w.sum.set, art: <OneSum w={w.sum} p={w.p} /> },
          { set: w.test.set, art: <TwoSignals w={w.test} tw={triesWords(locale)} of={[testedCases("rsi-30-70-4h"), testedCases("ma-cross-50-200-4h")]} /> },
          { set: w.jobs.set, art: <TwoJobs w={w.jobs} /> },
          { set: w.clean.set, art: <CleanUp w={w.clean} /> },
          { set: w.worth.set, art: <RoomForStop w={w.worth} p={w.p} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, w.answer.as], [w.answer.b, w.answer.bs], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Bare w={w.task} />,
    next: { ...w.next, art: <Taken alt={w.next.alt} /> },
  };
}
