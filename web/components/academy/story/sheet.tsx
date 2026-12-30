import type { Locale } from "@/lib/contracts";
import { sheetWords, type SheetWords } from "@/lib/ui/stories/sheet";
import look from "./looks/sheet";
import { Thirty } from "./month-hands";
import { Told, type Story, type StoryProps } from "./parts";
import { EightLines, EightQuestions, NothingHappened, OneChange, SendToFriend, SkipIt, Towards11 } from "./sheet-hands";

const Page = ({ w }: { w: SheetWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    {w.short.map((s, i) => (
      <p key={s}>
        <b>{i + 1}</b> {s}: ________
      </p>
    ))}
  </figure>
);

/** Lesson 31. The reader listens to their own thoughts at 11 pm, and writes the page that decides instead. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = sheetWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["sheet", look]}
        words={w}
        open={<Towards11 w={w.open} name={p.name} />}
        slip={[[w.slip.a, w.slip.as], [w.slip.b, w.slip.bs], [w.slip.rest]]}
        scenes={[
          { set: w.blank.set, art: <EightQuestions w={w.blank} names={w.lines.of.map((l) => l[0])} /> },
          { set: w.lines.set, art: <EightLines w={w.lines} /> },
          { set: w.friend.set, art: <SendToFriend w={w.friend} /> },
          { set: w.five.set, art: <NothingHappened w={w.five} /> },
          { set: w.eight.set, art: <SkipIt w={w.eight} /> },
          { set: w.change.set, art: <OneChange w={w.change} names={w.lines.of.map((l) => l[0])} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, w.answer.as], [w.answer.b, w.answer.bs], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Page w={w.task} />,
    next: {
      ...w.next,
      art: (
        <div className="cliff-plot">
          <Thirty day={17} alt={w.next.alt} />
        </div>
      ),
    },
  };
}
