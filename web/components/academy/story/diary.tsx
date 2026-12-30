import type { Locale } from "@/lib/contracts";
import { diaryWords, type DiaryWords } from "@/lib/ui/stories/diary";
import { walkThrough } from "@/lib/ui/walk";
import { Plot } from "./bars";
import { OneFix, OneWord, OtherLuck, SixLines, ThreeLies, WhatIsR, WholePage } from "./diary-hands";
import look from "./looks/diary";
import { Told, type Story, type StoryProps } from "./parts";

const LastWord = ({ w }: { w: DiaryWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    {[1, 2, 3].map((n) => (
      <p key={n}>
        <b>{n}</b> ____________
      </p>
    ))}
    <p>
      <b>{w.circle}</b>
    </p>
  </figure>
);

/** The falling price of the evening, also the opening of lesson 31. */
const LATE = walkThrough([100, 101, 99, 99.6, 96, 97, 93, 93.8, 89], 4, 14);

/** Lesson 30. Ten trades that lost money, and the word next to two of them. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = diaryWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["diary", look]}
        words={w}
        open={<OneWord w={w.open} trades={w.trades} name={p.name} />}
        slip={[[w.slip.a, "−₹330"], [w.slip.b, w.slip.bs], [w.slip.rest]]}
        scenes={[
          { set: w.six.set, art: <SixLines w={w.six} /> },
          { set: w.r.set, art: <WhatIsR w={w.r} /> },
          { set: w.ten.set, art: <WholePage w={w.ten} trades={w.trades} /> },
          { set: w.fix.set, art: <OneFix w={w.fix} trades={w.trades} /> },
          { set: w.luck.set, art: <OtherLuck w={w.luck} /> },
          { set: w.lies.set, art: <ThreeLies w={w.lies} yes={w.ten.yes} no={w.ten.no} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, "−₹330"], [w.answer.b, "+₹610"], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <LastWord w={w.task} />,
    next: {
      ...w.next,
      art: (
        <div className="cliff-plot">
          <Plot of={LATE} alt={w.next.alt} />
        </div>
      ),
    },
  };
}
