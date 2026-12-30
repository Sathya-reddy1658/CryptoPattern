import type { Locale } from "@/lib/contracts";
import { betWords } from "@/lib/ui/stories/bet";
import { real } from "@/lib/ui/boards/pieces";
import { holeWords, type HoleWords } from "@/lib/ui/stories/hole";
import { triesWords } from "@/lib/ui/stories/tries";
import { failed as trade } from "@/study/examples/fair-value-gap.json";
import gaps from "@/study/gap-facts.json";
import facts from "@/study/lesson-facts.json";
import { HowLong, KeepWaiting, ThirdLow, ThreePlaces, YouMove } from "./hole-hands";
import look from "./looks/hole";
import { Told, type Story, type StoryProps } from "./parts";
import { testedCases } from "./tested";
import { RunTrade } from "./trade";
import { Tries } from "./tries";

const Boxes = ({ w }: { w: HoleWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <p className="five-boxes" aria-hidden>
      ▢ ▢ ▢ ▢ ▢
    </p>
  </figure>
);

const alone = [[150, 118, 134, 96, 112, 88], [120, 136, 100, 116, 84, 98], [170, 150, 160, 128, 140, 118], [96, 108, 82, 92, 70, 80], [138, 126, 146, 110, 122, 104]];
const Five = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <svg viewBox="0 0 620 260" preserveAspectRatio="none" role="img" aria-label={alt} className="plot">
      {alone.map((ys, i) => (
        <polyline key={i} points={[...ys.map((v, k) => `${k * 90},${v}`), `520,${ys[5] + 96}`, `620,${ys[5] + 128}`].join(" ")} fill="none" stroke={i ? "var(--gold)" : "#f6f1e8"} strokeOpacity={0.9 - i * 0.12} strokeWidth={3} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  </div>
);

/** Lesson 26. The reader waits for a gap to be filled, and then counts all of them. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = holeWords(locale);
  const waits = (["10", "30", "100"] as const).map((n) => ({ touched: gaps.touched[n], filled: gaps.fullyFilled[n] }));
  return {
    body: (
      <Told
        {...p}
        look={["hole", look]}
        words={w}
        open={<KeepWaiting w={w.open} name={p.name} />}
        slip={[[w.slip.a, gaps.gaps.toLocaleString("en-IN")], [w.slip.b, w.slip.bs], [w.slip.rest]]}
        scenes={[
          { set: w.three.set, art: <ThirdLow w={w.three} k={w.k} /> },
          { set: w.care.set, art: <ThreePlaces w={w.care} /> },
          { set: w.count.set, art: <HowLong w={w.count} of={waits} /> },
          { set: w.plan.set, art: <YouMove w={w.plan} p={w.p} k={w.k} /> },
          {
            set: w.hard.set,
            art: (
              <>
                {/* The close that starts the trade stands at 24 in the study's candles, the stop at 40. */}
                <RunTrade w={w.hard.run} candles={real("fair-value-gap", "failed", 8, 43)} from={16} out={32} entry={trade.entry} stop={trade.stop} exit={trade.exit} short={betWords(locale)} amount={20_000} cost={facts.settings.costs} />
                <div className="second">
                  <Tries w={triesWords(locale)} of={testedCases("fair-value-gap-4h")} end={w.hard.end} why={w.hard.why} tag={w.hard.tag} />
                </div>
              </>
            ),
          },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, "75.7%"], [w.answer.b, "44.4%"], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Boxes w={w.task} />,
    next: { ...w.next, art: <Five alt={w.next.alt} /> },
  };
}
