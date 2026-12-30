import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { patternCards } from "@/lib/ui/pattern-cards";
import { namesWords, type NamesWords } from "@/lib/ui/stories/names";
import { walkThrough } from "@/lib/ui/walk";
import { failed, worked } from "@/study/examples/bull-flag.json";
import { Plot, Rule } from "./bars";
import look from "./looks/names";
import { All45, GivenBack, PlanIt, SameName, Squeezed, ThreeAsks, WhatBefore } from "./names-hands";
import { Told, type Story, type StoryProps } from "./parts";

const Three = ({ w }: { w: NamesWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <p>
      <b>1 ____________ 2 ____________ 3 ____________</b>
    </p>
    <p className="note">{w.note}</p>
  </figure>
);

const stuck = walkThrough([97, 99.7, 95.8, 99.5, 96.6, 99.7, 97.4, 104], 5, 17);
const Out = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <Plot of={stuck} alt={alt} front={({ y }) => <Rule d={`M0 ${y(100)}H620`} dashed />} />
  </div>
);

/** Lesson 21. Two real flags with the same name end differently, and the reader asks what a name is worth. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = namesWords(locale);
  // The close that starts the trade stands at 37 and 49, the end at 40 and 52.
  const flags = [
    { candles: real("bull-flag", "failed", 15, 41), until: 22, after: failed.moveAfterCosts },
    { candles: real("bull-flag", "worked", 27, 53), until: 22, after: worked.moveAfterCosts },
  ];
  const scores = patternCards(locale)
    .filter((c) => c.average !== null)
    .map((c) => ({ name: c.name, cases: c.cases, worked: c.worked ?? 0, chance: c.chance ?? 0, average: c.average ?? 0, few: c.few }))
    .sort((a, b) => b.average - a.average);
  return {
    body: (
      <Told
        {...p}
        look={["names", look]}
        words={w}
        open={<SameName w={w.open} flags={flags} name={p.name} />}
        slip={[[w.slip.one, "−₹414"], [w.slip.two, "+₹456"], [w.slip.rest]]}
        scenes={[
          { set: w.three.set, art: <ThreeAsks w={w.three} /> },
          { set: w.rest.set, art: <GivenBack w={w.rest} /> },
          { set: w.turn.set, art: <WhatBefore w={w.turn} /> },
          // 30 July to 11 August 2026. The first close outside the triangle stands at 60 in the study's candles.
          { set: w.squeeze.set, art: <Squeezed w={w.squeeze} candles={real("symmetrical-triangle", "worked", 14, 90)} out={46} lines={[[[6, 65409.56], [41, 65025.22]], [[26, 62300], [39, 63880]]]} /> },
          { set: w.plan.set, art: <PlanIt w={w.plan} /> },
          { set: w.score.set, art: <All45 w={w.score} of={scores} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, "45"], [w.answer.b, "0"], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Three w={w.task} />,
    next: { ...w.next, art: <Out alt={w.next.alt} /> },
  };
}
