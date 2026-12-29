import type { Locale } from "@/lib/contracts";
import { temperWords, type TemperWords } from "@/lib/ui/stories/temper";
import { walkThrough } from "@/lib/ui/walk";
import { Plot, Rule } from "./bars";
import look from "./looks/temper";
import { Told, type Story, type StoryProps } from "./parts";
import { Bored, Feelings, Signs, Toss, Tuesday } from "./temper-hands";

const Note = ({ w }: { w: TemperWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <ol className="note-card">
      {w.rules.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ol>
  </figure>
);

const jump = walkThrough([2996, 3003, 2997, 3002, 3024, 3018, 3050], 5, 5);
const Late = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <Plot of={jump} alt={alt} front={({ y }) => <Rule d={`M0 ${y(3000)}H620`} dashed />} />
  </div>
);

/** Lesson 19. A month of patience goes in ten minutes, and the reader looks for what changed. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = temperWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["temper", look]}
        words={w}
        open={<Tuesday w={w.open} name={p.name} />}
        slip={[[w.slip.month, "+₹2,400"], [w.slip.ten, "−₹2,400"], [w.slip.rest]]}
        scenes={[
          { set: w.three.set, art: <Feelings w={w.three} /> },
          { set: w.toss.set, art: <Toss w={w.toss} /> },
          { set: w.bored.set, art: <Bored w={w.bored} /> },
          { set: w.signs.set, art: <Signs w={w.signs} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.one, w.answer.oneSay], [w.answer.two, w.answer.twoSay], [w.answer.three, w.answer.threeSay]] }}
      />
    ),
    keep: w.keep,
    task: <Note w={w.task} />,
    next: { ...w.next, art: <Late alt={w.next.alt} /> },
  };
}
