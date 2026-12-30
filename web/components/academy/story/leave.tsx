import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { betWords } from "@/lib/ui/stories/bet";
import { leaveWords, type LeaveWords } from "@/lib/ui/stories/leave";
import { triesWords } from "@/lib/ui/stories/tries";
import { failed as trade } from "@/study/examples/breakout-retest.json";
import facts from "@/study/lesson-facts.json";
import { Dial } from "./dial";
import { ChaseOrWait, Finger, Twins, WhereClosed } from "./leave-hands";
import look from "./looks/leave";
import { Told, type Story, type StoryProps } from "./parts";
import { testedCases } from "./tested";
import { RunTrade } from "./trade";
import { Tries } from "./tries";

const Compare = ({ w }: { w: LeaveWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    {w.rows.map((r) => (
      <p key={r}>
        {r}: <b>________</b>
      </p>
    ))}
  </figure>
);

/** Lesson 22. The price leaves its box. Both choices cost something, and the reader works out what. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = leaveWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["leave", look]}
        words={w}
        open={<Finger w={w.open} name={p.name} />}
        slip={[[w.slip.a, `₹${100 * w.k}`], [w.slip.b, `₹${104 * w.k}`], [w.slip.rest]]}
        scenes={[
          { set: w.close.set, art: <WhereClosed w={w.close} k={w.k} /> },
          { set: w.wait.set, art: <ChaseOrWait w={w.wait} k={w.k} /> },
          { set: w.fake.set, art: <Twins w={w.fake} /> },
          // The close that starts the trade stands at 37 in the study's candles, the stop at 39.
          { set: w.real.set, art: <RunTrade w={w.real} candles={real("breakout-retest", "failed", 10, 42)} from={27} out={29} entry={trade.entry} stop={trade.stop} exit={trade.exit} short={betWords(locale)} amount={20_000} cost={facts.settings.costs} /> },
          { set: w.test.set, art: <Tries w={triesWords(locale)} of={testedCases("breakout-retest-4h")} end={w.test.end} why={w.test.why} tag={w.test.tag} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[`${w.answer.a}, ${w.answer.per}`, `₹${7 * w.k}`], [`${w.answer.b}, ${w.answer.per}`, `₹${(3.5 * w.k).toFixed(2).replace(".00", "")}`], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Compare w={w.task} />,
    next: { ...w.next, art: <Dial value={28} alt={w.next.alt} /> },
  };
}
