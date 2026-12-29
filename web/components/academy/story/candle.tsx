import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { real } from "@/lib/ui/boards/pieces";
import { candleWords, type CandleWords } from "@/lib/ui/stories/candle";
import facts from "@/study/lesson-facts.json";
import { After, Build, Fall, FourHours, FourLooks, Order } from "./candle-hands";
import { End } from "./hands";
import look from "./looks/candle";
import { Look, Receipt, Scene, Words, type Story, type StoryProps } from "./parts";

const GREEN = Math.round(facts.BTCUSDT.green4h * 1000);

/** 1,000 candles, 40 in a row. */
const Toss = ({ w }: { w: CandleWords["toss"] }) => {
  const rows = Math.floor(GREEN / 40);
  return (
    <figure className="toss">
      <p className="toss-set">{w.set}</p>
      <div className="toss-sums num">
        <p data-ink="up">
          <b>{GREEN}</b> {w.green}
        </p>
        <p data-ink="down">
          <b>{1000 - GREEN}</b> {w.red}
        </p>
      </div>
      <svg viewBox="0 0 640 400" role="img" aria-label={w.alt}>
        <defs>
          {["up", "down"].map((k) => (
            <pattern key={k} id={`toss-${k}`} width={16} height={16} patternUnits="userSpaceOnUse">
              <rect x={5} y={2} width={6} height={12} fill={`var(--${k})`} />
            </pattern>
          ))}
        </defs>
        <rect width={640} height={400} fill="url(#toss-down)" fillOpacity={0.8} />
        <path d={`M0 0H640V${rows * 16}H${(GREEN % 40) * 16}V${(rows + 1) * 16}H0Z`} fill="#07080d" />
        <path d={`M0 0H640V${rows * 16}H${(GREEN % 40) * 16}V${(rows + 1) * 16}H0Z`} fill="url(#toss-up)" />
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} />
    </figure>
  );
};

/** Lesson 7. One real candle: first lived through, then built, then doubted. */
function Candle({ w, name, title, intro, parts }: StoryProps & { w: CandleWords }) {
  const june = real("hammer", "failed");
  const [build, tells, green, mistake] = parts;
  return (
    <>
      <Look name="candle" css={look} />
      <FourHours w={w.day} name={name} />
      <Receipt title={title} slip={[[w.slip.fell, "$2,759"], [w.slip.back, "$64,363"], [w.slip.line]]}>
        <Words label={w.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      <Scene part={build} words={w.words} set={w.build.set}>
        <div className="shell">
          <Build w={w.build} />
        </div>
      </Scene>
      <Scene part={tells} words={w.words} set={w.order.set}>
        <div className="shell">
          <Order w={w.order} />
          <Toss w={w.toss} />
        </div>
      </Scene>
      <Scene part={green} words={w.words} set={w.fall.set}>
        <div className="shell">
          <Fall w={w.fall} days={june} />
        </div>
      </Scene>
      <Scene part={mistake} words={w.words} set={w.live.set}>
        <div className="shell">
          <FourLooks w={w.live} />
        </div>
      </Scene>
      <section className="answer answer-chart">
        <div className="shell">
          <p className="answer-line">{w.after.line}</p>
          <p className="answer-set">{w.after.set}</p>
          <After w={w.after} before={june.slice(13, 21)} next={june.slice(21)} />
        </div>
      </section>
    </>
  );
}

const Say = ({ w }: { w: CandleWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    <p className="say">{w.say}</p>
    <ol className="say-lines">
      {[1, 2, 3, 4, 5].map((n) => (
        <li key={n}>{n}</li>
      ))}
    </ol>
    <p>
      {w.ban} <s>{w.no[0]}</s> <s>{w.no[1]}</s>
    </p>
  </figure>
);

const Twins = ({ alt }: { alt: string }) => (
  <svg viewBox="0 0 300 260" role="img" aria-label={alt} className="cliff-twins">
    {[70, 230].map((x) => (
      <g key={x} fill="#e9e3d6">
        <rect x={x - 32} y={14} width={64} height={30} />
        <rect x={x - 3} y={8} width={6} height={244} />
      </g>
    ))}
  </svg>
);

export default function story(locale: Locale, p: StoryProps): Story {
  const w = candleWords(locale);
  return { body: <Candle w={w} {...p} />, keep: w.keep, task: <Say w={w.task} />, next: { ...w.next, art: <Twins alt={w.next.alt} /> } };
}
