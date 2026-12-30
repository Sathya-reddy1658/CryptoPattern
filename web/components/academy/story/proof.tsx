import type { Locale } from "@/lib/contracts";
import { diaryWords } from "@/lib/ui/stories/diary";
import { proofWords, type ProofWords } from "@/lib/ui/stories/proof";
import { TenBars } from "./diary-hands";
import look from "./looks/proof";
import { Told, type Story, type StoryProps } from "./parts";
import { AfterCosts, CoverUp, Forward, Prettiest, Skipped, TallySheet, ThirtyTosses } from "./proof-hands";

const Rules = ({ w }: { w: ProofWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    {[1, 2, 3].map((n) => (
      <p key={n}>
        <b>{n}</b> ________________ ?
      </p>
    ))}
    <p>
      {w.ten}: <b>▢▢▢▢▢ ▢▢▢▢▢</b>
    </p>
  </figure>
);

/** Lesson 29. An old chart shows three winners, and then the five failures the eye had skipped. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = proofWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["proof", look]}
        words={w}
        open={<Skipped w={w.open} name={p.name} />}
        slip={[[w.slip.a, w.slip.as], [w.slip.rest]]}
        scenes={[
          { set: w.hide.set, art: <CoverUp w={w.hide} cases={w.cases} /> },
          { set: w.tally.set, art: <TallySheet w={w.tally} cols={w.hide.cols} results={w.hide.results} cases={w.cases} /> },
          { set: w.sum.set, art: <AfterCosts w={w.sum} cost={w.cost} /> },
          {
            set: w.luck.set,
            art: (
              <>
                <ThirtyTosses w={w.luck} />
                <div className="second">
                  <p className="second-set">{w.pretty.set}</p>
                  <Prettiest w={w.pretty} />
                </div>
              </>
            ),
          },
          { set: w.forward.set, art: <Forward w={w.forward} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, w.answer.as], [w.answer.b, w.answer.bs], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Rules w={w.task} />,
    next: {
      ...w.next,
      art: (
        <div className="cliff-plot">
          <TenBars of={diaryWords(locale).trades} alt={w.next.alt} marked />
        </div>
      ),
    },
  };
}
