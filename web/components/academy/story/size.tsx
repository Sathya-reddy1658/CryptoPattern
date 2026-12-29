import type { Locale } from "@/lib/contracts";
import { sizeWords, type SizeWords } from "@/lib/ui/stories/size";
import { inr } from "./hands";
import look from "./looks/size";
import { Told, type Story, type StoryProps } from "./parts";
import { ClimbBack, Doubling, Eleven, LosingRun, SameLoss, TheSum, TooFast } from "./size-hands";

const Mine = ({ w }: { w: SizeWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <p>
      {w.lose}: <b>₹________</b>
    </p>
    <p>
      {w.size}: <b>₹________</b>
    </p>
    <p className="note">{w.note}</p>
  </figure>
);

const Twenty = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <svg viewBox="0 0 620 200" preserveAspectRatio="none" role="img" aria-label={alt} className="plot">
      <rect x={20} y={10} width={29} height={180} fill="var(--gold)" />
      <rect x={49} y={10} width={551} height={180} fill="var(--gold)" fillOpacity={0.16} stroke="var(--gold)" strokeDasharray="7 7" vectorEffect="non-scaling-stroke" />
    </svg>
  </div>
);

/** Lesson 17. Two people lose the same eleven trades, and the reader finds the one number that made the difference. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = sizeWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["size", look]}
        words={w}
        open={<Eleven w={w.open} name={p.name} />}
        slip={[[w.slip.one, "₹44,767"], [w.slip.two, "₹15,691"], [w.slip.rest]]}
        scenes={[
          { set: w.sum.set, art: <TheSum w={w.sum} /> },
          { set: w.three.set, art: <SameLoss w={w.three} /> },
          { set: w.run.set, art: <LosingRun w={w.run} /> },
          { set: w.climb.set, art: <ClimbBack w={w.climb} /> },
          { set: w.gap.set, art: <TooFast w={w.gap} /> },
          { set: w.double.set, art: <Doubling w={w.double} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.lose, inr(w.loss)], [w.answer.stop, inr(w.loss / 0.043)], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Mine w={w.task} />,
    next: { ...w.next, art: <Twenty alt={w.next.alt} /> },
  };
}
