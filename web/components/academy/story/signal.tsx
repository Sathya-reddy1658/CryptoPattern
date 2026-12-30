import type { Locale } from "@/lib/contracts";
import { signalWords, type SignalWords } from "@/lib/ui/stories/signal";
import look from "./looks/signal";
import { Told, type Story, type StoryProps } from "./parts";
import { Clock, FiveRoads, HowMuch, JustTonight, OneLine, PlaceAll, Reason, TwoRoads } from "./signal-hands";

const Five = ({ w }: { w: SignalWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <ol className="five-min">
      {w.rows.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ol>
  </figure>
);

const Heads = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <svg viewBox="0 0 620 240" preserveAspectRatio="none" role="img" aria-label={alt} className="plot">
      <polyline points="10,220 80,150 140,90 210,170 310,20 410,170 480,90 540,150 610,220" fill="none" stroke="var(--gold)" strokeWidth={4} vectorEffect="non-scaling-stroke" />
      <path d="M10 170H610" stroke="#8b90a5" strokeDasharray="7 7" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  </div>
);

/** Lesson 20. A signal seen 33 minutes late, and five minutes to decide about it. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = signalWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["signal", look]}
        words={w}
        open={<Clock w={w.open} name={p.name} />}
        slip={[[w.slip.signal, "3,000"], [w.slip.now, "3,050"], [w.slip.rest]]}
        scenes={[
          { set: w.same.set, art: <TwoRoads w={w.same} /> },
          { set: w.reason.set, art: <Reason w={w.reason} /> },
          { set: w.size.set, art: <HowMuch w={w.size} /> },
          { set: w.place.set, art: <PlaceAll w={w.place} /> },
          { set: w.line.set, art: <OneLine w={w.line} /> },
          { set: w.ends.set, art: <FiveRoads w={w.ends} /> },
          { set: w.night.set, art: <JustTonight w={w.night} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.one, w.answer.oneSay], [w.answer.two, w.answer.twoSay], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Five w={w.task} />,
    next: { ...w.next, art: <Heads alt={w.next.alt} /> },
  };
}
