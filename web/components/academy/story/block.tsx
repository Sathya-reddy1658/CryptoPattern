import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { betWords } from "@/lib/ui/stories/bet";
import { blockWords, type BlockWords } from "@/lib/ui/stories/block";
import { triesWords } from "@/lib/ui/stories/tries";
import { failed as trade } from "@/study/examples/order-block.json";
import facts from "@/study/lesson-facts.json";
import { Bars } from "./bars";
import { BigBuyer, ComesBack, FourSteps, GoBack, WeakList } from "./block-hands";
import look from "./looks/block";
import { Told, type Story, type StoryProps } from "./parts";
import { testedCases } from "./tested";
import { RunTrade } from "./trade";
import { Tries } from "./tries";

const Tally = ({ w }: { w: BlockWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    {[1, 2, 3, 4, 5].map((n) => (
      <p key={n}>
        <b>{n}</b> ▢ {w.yes} &nbsp; ▢ {w.no}
      </p>
    ))}
  </figure>
);

const Hole = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <svg viewBox="0 0 400 220" role="img" aria-label={alt} className="hole">
      <rect y={92} width={400} height={40} fill="var(--gold)" fillOpacity={0.2} />
      <path d="M0 92H400M0 132H400" stroke="var(--gold)" strokeWidth={2} strokeDasharray="7 6" />
      <Bars of={[{ open: 180, close: 150, high: 132, low: 196 }, { open: 150, close: 66, high: 58, low: 158 }, { open: 66, close: 40, high: 26, low: 92 }].map((c) => ({ open: 220 - c.open, close: 220 - c.close, high: 220 - c.high, low: 220 - c.low }))} x={(i) => 110 + i * 90} y={(p) => 220 - p} w={42} wick={4} />
    </svg>
  </div>
);

/** Lesson 25. The reader goes back from the top of a rocket to one red candle, and asks why people wait for it. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = blockWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["block", look]}
        words={w}
        open={<GoBack w={w.open} name={p.name} />}
        slip={[[w.slip.a, w.slip.as], [w.slip.b, w.slip.bs], [w.slip.rest]]}
        scenes={[
          { set: w.idea.set, art: <BigBuyer w={w.idea} k={w.k} /> },
          { set: w.steps.set, art: <FourSteps w={w.steps} /> },
          { set: w.weak.set, art: <WeakList w={w.weak} /> },
          { set: w.back.set, art: <ComesBack w={w.back} p={w.p} k={w.k} /> },
          // The close that starts the trade stands at 26 in the study's candles, the stop at 37.
          { set: w.real.set, art: <RunTrade w={w.real} candles={real("order-block", "failed", 2, 39)} from={24} out={35} entry={trade.entry} stop={trade.stop} exit={trade.exit} short={betWords(locale)} amount={20_000} cost={facts.settings.costs} /> },
          { set: w.test.set, art: <Tries w={triesWords(locale)} of={testedCases("order-block-4h")} end={w.test.end} why={w.test.why} tag={w.test.tag} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, "40.2%"], [w.answer.b, "45.6%"], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Tally w={w.task} />,
    next: { ...w.next, art: <Hole alt={w.next.alt} /> },
  };
}
