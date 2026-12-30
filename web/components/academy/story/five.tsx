import type { Locale } from "@/lib/contracts";
import { fiveWords, type FiveWords } from "@/lib/ui/stories/five";
import facts from "@/study/course-facts.json";
import { Bars } from "./bars";
import { BadDays, FourLooks, OneLimit, SpreadIt, Strings, ThatDay, WhatHelps, type Coin } from "./five-hands";
import look from "./looks/five";
import { Told, type Story, type StoryProps } from "./parts";

const Sheet = ({ w }: { w: FiveWords["task"] }) => (
  <figure className="task-look">
    <figcaption>{w.look}</figcaption>
    {[1, 2, 3].map((n) => (
      <p key={n}>
        ____________ <b>₹______</b>
      </p>
    ))}
    <p>
      {w.total}: <b>₹______</b>
    </p>
  </figure>
);

const { biggestCandle: big } = facts.news;
const Monster = ({ alt }: { alt: string }) => (
  <div className="cliff-plot">
    <svg viewBox="0 0 400 240" role="img" aria-label={alt} className="monster">
      <Bars of={[big]} x={() => 200} y={(p) => 230 - ((p - 3700) / 1900) * 220} w={64} wick={5} />
      <path d="M140 137H20M260 137H380" stroke="#5b6076" strokeDasharray="4 6" strokeWidth={2} />
    </svg>
  </div>
);

const { together } = facts;
const coins: Coin[] = ([["Ether", "ETHUSDT"], ["Solana", "SOLUSDT"], ["XRP", "XRPUSDT"], ["Dogecoin", "DOGEUSDT"], ["Cardano", "ADAUSDT"]] as const).map(([name, id]) => ({
  name,
  day: together.worstDay2026[id],
  bad: together.coins[id].averageOnBadDays,
  fell: together.coins[id].alsoFellOnBadDays,
}));

/** Lesson 27. The reader spreads ₹50,000 over five coins, and one day shows that it was one bet. */
export default function story(locale: Locale, p: StoryProps): Story {
  const w = fiveWords(locale);
  return {
    body: (
      <Told
        {...p}
        look={["five", look]}
        words={w}
        open={<SpreadIt w={w.open} coins={coins} name={p.name} />}
        slip={[[w.slip.a, "−₹7,860"], [w.slip.b, "−₹7,010"], [w.slip.rest]]}
        scenes={[
          { set: w.string.set, art: <BadDays w={w.string} coins={coins} all={{ fell: together.allFiveFellOnBadDays, bad: together.fiveEqualPartsOnBadDays }} /> },
          { set: w.why.set, art: <Strings w={w.why} coins={coins} /> },
          { set: w.day.set, art: <ThatDay w={w.day} coins={coins} btc={together.worstDay2026.BTCUSDT} /> },
          { set: w.cap.set, art: <OneLimit w={w.cap} /> },
          { set: w.before.set, art: <FourLooks w={w.before} /> },
          { set: w.help.set, art: <WhatHelps w={w.help} coins={coins} day={together.worstDay2026.fiveEqualParts} /> },
        ]}
        answer={{ line: w.answer.line, slip: [[w.answer.a, "5"], [w.answer.b, w.answer.bs], [w.answer.rest]] }}
      />
    ),
    keep: w.keep,
    task: <Sheet w={w.task} />,
    next: { ...w.next, art: <Monster alt={w.next.alt} /> },
  };
}
