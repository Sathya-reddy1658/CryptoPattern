import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { days, real } from "@/lib/ui/boards/pieces";
import { trendWords, type TrendWords } from "@/lib/ui/stories/trend";
import { walkThrough } from "@/lib/ui/walk";
import facts from "@/study/lesson-facts.json";
import { Bars, scaleY } from "./bars";
import look from "./looks/trend";
import { Answer, Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";
import { Cheat, Friend, Mood, Piles, Rule, Still, TwoCharts } from "./trend-hands";

/** Lesson 12. The reader's own answer moves with what they own. A rule does not. */
function Trend({ w, name, title, intro, parts }: StoryProps & { w: TrendWords }) {
  // Mid July 2026 for the opening. For the checks 30 August to 7 September 2026, where all three answers come up.
  const july = real("symmetrical-triangle", "failed", 0, 32);
  // 28 September 2025: the same moment rises on 4 hours and falls on 1 day.
  const coin = real("inverse-cup-and-handle", "failed", 0, 136);
  const { rising, falling } = facts.BTCUSDT.trend4h;
  const [up, down] = [Math.round(rising * 1000), Math.round(falling * 1000)];
  const names = [w.rule.names.up, w.rule.names.down, w.rule.names.neither];
  const of = (c: "BTCUSDT" | "ETHUSDT"): [number, number] => [Math.round(facts[c].followingTrendWorked * 1000), Math.round(facts[c].followingTrendFailed * 1000)];
  const scenes = [
    { set: w.rule.set, art: <Rule w={w.rule} candles={real("rising-wedge", "worked", 13, 63)} /> },
    { set: w.piles.set, art: <Piles w={w.piles} names={names} parts={[up, down, 1000 - up - down]} /> },
    { set: w.friend.set, art: <Friend w={w.friend} coins={[of("BTCUSDT"), of("ETHUSDT")]} /> },
    { set: w.two.set, art: <TwoCharts w={w.two} sets={[coin.slice(118), days(coin.slice(5))]} /> },
    { set: w.still.set, art: <Still w={w.still} /> },
    { set: w.cheat.set, art: <Cheat w={w.cheat} /> },
  ];
  return (
    <>
      <Look name="trend" css={look} />
      <Mood w={w.mood} name={name} candles={july} />
      <Receipt title={title} slip={[[w.slip.you, w.slip.youSay], [w.slip.sold, w.slip.soldSay], [w.slip.line]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {scenes.map(({ set, art }, i) => (
        <Scene key={parts[i].id} part={parts[i]} words={w.words} set={set}>
          <div className="shell">{art}</div>
        </Scene>
      ))}
      <Answer line={w.answer.line} slip={[[w.answer.yes, names[0]], [w.answer.no, names[1]], [w.answer.split, names[2]], [w.answer.rest]]} />
    </>
  );
}

const Sheet = ({ w }: { w: TrendWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <table className="trend-sheet">
      <thead>
        <tr>
          {w.head.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {w.coins.map((c) => (
          <tr key={c}>
            <td>{c}</td>
            <td>________</td>
            <td>________</td>
          </tr>
        ))}
      </tbody>
    </table>
  </figure>
);

const path = walkThrough([50, 66, 56, 74, 58, 70, 62, 67], 5, 13);
const py = scaleY(46, 78, 260);
const px = (i: number) => 10 + i * (600 / path.length);
const [peakA, peakB, lowA, lowB] = [14, 24, 9, 19];
const through = (i: number, k: number, side: "high" | "low") => {
  const rise = (path[k][side] - path[i][side]) / (k - i);
  const at = (n: number) => py(path[i][side] + rise * (n - i));
  return `M${px(0)} ${at(0)}L${px(path.length)} ${at(path.length)}`;
};
const TwoLines = ({ alt }: { alt: string }) => (
  <svg viewBox="0 0 620 260" preserveAspectRatio="none" role="img" aria-label={alt} className="cliff-lines">
    <Bars of={path} x={px} y={py} w={10} wick={1.8} />
    <path d={through(lowA, lowB, "low")} stroke="var(--up)" strokeWidth={3} vectorEffect="non-scaling-stroke" />
    <path d={through(peakA, peakB, "high")} stroke="var(--down)" strokeWidth={3} vectorEffect="non-scaling-stroke" />
  </svg>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = trendWords(locale);
  return { body: <Trend w={w} {...p} />, keep: w.keep, task: <Sheet w={w.task} />, next: { ...w.next, art: <TwoLines alt={w.next.alt} /> } };
}
