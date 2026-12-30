import type { Locale } from "@/lib/contracts";
import { monthWords, type MonthWords } from "@/lib/ui/stories/month";
import look from "./looks/month";
import { End } from "./hands";
import { DaySeventeen, OnPlan, SmallSteps, TenLate, Thirty, ThreeParts, WhoPassed } from "./month-hands";
import { Told, type Story, type StoryProps } from "./parts";

const Squares = ({ w, alt }: { w: MonthWords["task"]; alt: string }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <Thirty day={1} alt={alt} />
    <p>
      {w.alarm}: <b>__:__</b>
    </p>
  </figure>
);

/** All free lessons as marks, and what the reader can do now. Nothing to press: this one is a picture. */
const Finished = ({ w }: { w: MonthWords["done"] }) => (
  <figure className="finished side">
    <svg viewBox="0 0 400 130" role="img" aria-label={w.alt}>
      {Array.from({ length: 32 }, (_, i) => (
        <path key={i} d={`M${(i % 16) * 25 + 12} ${Math.floor(i / 16) * 62 + 8}v46`} stroke="var(--gold)" strokeWidth={7} />
      ))}
    </svg>
    <ul>
      {w.of.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ul>
    <End end={w.end} why={w.why} />
  </figure>
);

const Night = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <svg viewBox="0 0 620 220" preserveAspectRatio="none" role="img" aria-label={alt} className="plot">
      <polyline points="0,62 60,56 130,64 210,58 290,66 370,57 450,63 540,58 620,61" fill="none" stroke="#f6f1e8" strokeWidth={3} vectorEffect="non-scaling-stroke" />
      <path d="M0 130H200V154H400V178H600V202H620" fill="none" stroke="var(--down)" strokeWidth={4} vectorEffect="non-scaling-stroke" />
    </svg>
  </div>
);

/** Lesson 32, the last free one. The reader reaches day 17, and nothing has happened. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = monthWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["month", look]}
        words={w}
        open={<DaySeventeen w={w.open} name={p.name} />}
        slip={[[w.slip.a, "₹0"], [w.slip.b, w.slip.bs], [w.slip.rest]]}
        scenes={[
          { set: w.days.set, art: <ThreeParts w={w.days} /> },
          { set: w.missed.set, art: <TenLate w={w.missed} /> },
          { set: w.score.set, art: <OnPlan w={w.score} /> },
          { set: w.two.set, art: <WhoPassed w={w.two} /> },
          { set: w.heart.set, art: <SmallSteps w={w.heart} /> },
          { set: w.done.set, art: <Finished w={w.done} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, w.answer.as], [w.answer.b, w.answer.bs], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Squares w={w.task} alt={w.open.alt} />,
    next: { ...w.next, art: <Night alt={w.next.alt} /> },
  };
}
