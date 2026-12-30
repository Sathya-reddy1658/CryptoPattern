import type { Locale } from "@/lib/contracts";
import { betWords } from "@/lib/ui/stories/bet";
import { real } from "@/lib/ui/boards/pieces";
import { pileWords, type PileWords } from "@/lib/ui/stories/pile";
import { triesWords } from "@/lib/ui/stories/tries";
import { walkThrough } from "@/lib/ui/walk";
import { failed as trade } from "@/study/examples/liquidity-sweep.json";
import facts from "@/study/lesson-facts.json";
import { Plot } from "./bars";
import { inr } from "./hands";
import look from "./looks/pile";
import { Told, type Story, type StoryProps } from "./parts";
import { FourPiles, ManySellers, MoveStop, OpenCandle, ThreeSteps, YourStop } from "./pile-hands";
import { testedCases } from "./tested";
import { RunTrade } from "./trade";
import { Tries } from "./tries";

const Mine = ({ w }: { w: PileWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    {w.rows.map((r) => (
      <p key={r}>
        {r}: <b>₹________</b>
      </p>
    ))}
  </figure>
);

const rocket = [...walkThrough([100, 97, 99, 96.5, 98], 3, 5), { open: 98, close: 96.2, high: 98.4, low: 95.8 }, ...walkThrough([96.2, 106, 114, 113, 122], 2, 5)];
const Rocket = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <Plot of={rocket} alt={alt} back={({ x, y }) => <rect x={x(12) - 18} width={36} y={y(98.4) - 12} height={y(95.8) - y(98.4) + 24} fill="none" stroke="var(--gold)" strokeWidth={2} vectorEffect="non-scaling-stroke" />} />
  </div>
);

/** Lesson 24. The reader puts a stop where everybody puts it, and the price comes to fetch it. */
export default function story(locale: Locale, props: StoryProps): Story {
  const w = pileWords(locale);
  const p = w.p;
  const sums = [`₹${p.low}`, `₹${p.dip}`, `₹${p.entry}`, `₹${p.stop}`, `₹${p.entry - p.stop} (${p.risk})`, inr(p.size)];
  return {
    body: (
      <Told
        {...props}
        look={["pile", look]}
        words={w}
        open={<YourStop w={w.open} p={p} name={props.name} />}
        slip={[[w.slip.a, `₹${p.low}`], [w.slip.b, `₹${p.dip}`], [w.slip.rest]]}
        scenes={[
          { set: w.mean.set, art: <ManySellers w={w.mean} /> },
          { set: w.where.set, art: <FourPiles w={w.where} p={p} /> },
          { set: w.sweep.set, art: <ThreeSteps w={w.sweep} p={p} /> },
          { set: w.wait.set, art: <OpenCandle w={w.wait} /> },
          {
            set: w.trade.set,
            art: (
              <>
                {/* The close that starts the trade stands at 29 in the study's candles, the stop at 31. */}
                <RunTrade w={w.trade.run} candles={real("liquidity-sweep", "failed", 6, 34)} from={23} out={25} entry={trade.entry} stop={trade.stop} exit={trade.exit} short={betWords(locale)} amount={20_000} cost={facts.settings.costs} />
                <figure className="sweep-sum">
                  <figcaption>{w.trade.sizeName}</figcaption>
                  <dl className="num">
                    {w.trade.size.map((t, i) => (
                      <div key={t}>
                        <dt>{t}</dt>
                        <dd>{sums[i]}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="note">{w.trade.sizeTag}</p>
                </figure>
              </>
            ),
          },
          { set: w.test.set, art: <Tries w={triesWords(locale)} of={testedCases("liquidity-sweep-4h")} end={w.test.end} why={w.test.why} tag={w.test.tag} /> },
          { set: w.move.set, art: <MoveStop w={w.move} p={p} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, w.answer.as], [w.answer.b, w.answer.bs], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Mine w={w.task} />,
    next: { ...w.next, art: <Rocket alt={w.next.alt} /> },
  };
}
