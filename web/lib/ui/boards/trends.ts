import facts from "@/study/lesson-facts.json";
import type { Board } from "../board-types";
import { average, days, real, trendOf } from "./pieces";

const board = (t: (en: string, hi: string) => string): Board => {
  const name = { up: t("Rising", "Chadh raha"), down: t("Falling", "Gir raha"), neither: t("Neither", "Dono nahi") };
  // Every stretch of one real chart, coloured by the rule. The first 19 candles only feed the average.
  const whole = real("order-block", "worked");
  const states = trendOf(whole).slice(19);
  const coloured = whole.slice(19);
  const [bottom, top] = [Math.min(...coloured.map((c) => c.low)), Math.max(...coloured.map((c) => c.high))];
  const starts = states.flatMap((s, i) => (s !== states[i - 1] ? [i] : []));
  const stretches = starts.map((from, k) => {
    const to = (starts[k + 1] ?? states.length) - 1;
    const state = states[from] ?? "neither";
    return { low: bottom, high: top, from, to, tone: state === "neither" ? ("plain" as const) : state, label: to - from >= 8 ? name[state] : undefined };
  });
  // 17 to 21 July 2026. The last candle stands at 25, the one ten candles earlier at 15.
  const checked = real("symmetrical-triangle", "failed", 0, 44);
  const line = average(checked, 20, "gold").map((l) => ({ ...l, from: [l.from[0] - 19, l.from[1]] as [number, number], to: [l.to[0] - 19, l.to[1]] as [number, number] }));
  const now = checked.slice(19);
  // The same moment, 28 September 2025: rising on 4 hours, falling on 1 day.
  const coin = real("inverse-cup-and-handle", "failed", 0, 136);
  const parts = (c: "BTCUSDT" | "ETHUSDT") => {
    const { rising, falling } = facts[c].trend4h;
    const [up, down] = [Math.round(rising * 1000), Math.round(falling * 1000)];
    return [{ n: up, ink: "up" as const, word: name.up }, { n: down, ink: "down" as const, word: name.down }, { n: 1000 - up - down, ink: "grey" as const, word: name.neither }];
  };
  const share = (n: number) => `${(n * 100).toFixed(1)}%`;
  return {
    hook: {
      alt: t("A real Bitcoin chart from 2 to 12 September 2026, split by one fixed rule: a stretch that is falling, one rising, ten candles that are neither, and one falling again.", "Bitcoin ka asli chart, 2 se 12 September 2026, ek hi rule se baanta hua: pehle gir raha, phir chadh raha, phir das candle dono nahi, phir se gir raha."),
      tag: t("Bitcoin, 4 hours, 2 to 12 September 2026", "Bitcoin, 4 ghante, 2 se 12 September 2026"),
      art: { kit: "chart", upto: [coloured.length], chart: { candles: coloured, zones: stretches, alt: "" } },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        words: "right",
        beats: [t("Check one: is the last close above the average of 20?", "Pehla check: aakhri close 20 ke average se upar?"), t("Check two: is it above the close from 10 candles ago?", "Doosra check: 10 candle pehle wale close se upar?"), t("Two times yes: rising. If they disagree: neither.", "Dono haan: chadh raha. Ek haan, ek na: dono nahi.")],
        term: [t("Average of 20", "20 ka average"), t("the last 20 closing prices, added up and divided by 20", "aakhri 20 close jodo, 20 se baanto")],
        alt: t("Bitcoin's 4-hour chart, 17 to 21 July 2026. The last close, $66,677, is above the gold line, the average of 20. It is also above $64,723, the close from ten candles ago. Both checks say yes, so the trend is rising.", "Bitcoin ka 4-hour chart, 17 se 21 July 2026. Aakhri close $66,677, sunehri line yaani 20 ke average se upar. 10 candle pehle ke close $64,723 se bhi upar. Dono haan, to chadh raha hai."),
        tag: t("Bitcoin, 17 to 21 July 2026", "Bitcoin, 17 se 21 July 2026"),
        art: {
          kit: "chart",
          upto: [26],
          chart: {
            candles: now,
            lines: line,
            levels: [{ price: now[15].close, label: "$64,723", tone: "room", from: 15 }],
            marks: [{ at: 15, text: t("10 candles ago", "10 candle pehle"), below: true }, { at: 25, text: t("Now: rising", "Abhi: chadh raha") }],
            alt: "",
          },
          showAt: { levels: [1], marks: [1, 2] },
        },
      },
      {
        part: 1,
        flood: "gold",
        kind: "try",
        beats: [t("About one candle in seven is neither up nor down.", "Lagbhag saat mein se ek candle na upar, na neeche.")],
        alt: t("1,000 squares for all 4-hour Bitcoin candles since August 2017: 451 rising, 403 falling, 146 neither. Ethereum is close to that, with 444, 407 and 149.", "August 2017 se Bitcoin ki 4-hour candles, 1,000 khaanon mein: 451 chadh raha, 403 gir raha, 146 dono nahi. Ethereum bhi aas paas: 444, 407, 149."),
        hand: t("Tap to switch the coin", "Coin badalne ke liye tap karo"),
        tag: t("4-hour candles, Aug 2017 to Sep 2026", "4-hour candles, Aug 2017 se Sep 2026"),
        art: { kit: "count", total: 1000, unit: t("out of every 1,000 candles", "har 1,000 candle mein se"), sets: [{ name: "Bitcoin", parts: parts("BTCUSDT") }, { name: "Ethereum", parts: parts("ETHUSDT") }] },
      },
      {
        part: 2,
        flood: "night",
        words: "right",
        beats: [t("We went with the trend every time. Slightly ahead, before costs.", "Hum har baar trend ke saath gaye. Thoda sa aage, kharche se pehle."), t("Each trade costs 0.30%. That small lead can vanish inside it.", "Har trade ka kharcha 0.30%. Itna chhota fayda usi mein ghus sakta hai.")],
        alt: t(`Trades with the trend on 4-hour Bitcoin: ${share(facts.BTCUSDT.followingTrendWorked)} worked, ${share(facts.BTCUSDT.followingTrendFailed)} failed. Ethereum: ${share(facts.ETHUSDT.followingTrendWorked)} and ${share(facts.ETHUSDT.followingTrendFailed)}. That is before costs of 0.30% per trade. The lead is small.`, `4-hour Bitcoin par trend ke saath trade: ${share(facts.BTCUSDT.followingTrendWorked)} chale, ${share(facts.BTCUSDT.followingTrendFailed)} fail. Ethereum: ${share(facts.ETHUSDT.followingTrendWorked)} aur ${share(facts.ETHUSDT.followingTrendFailed)}. Yeh 0.30% kharche se pehle hai. Fayda chhota hai.`),
        tag: t("4 hours, Aug 2017 to Sep 2026", "4 ghante, Aug 2017 se Sep 2026"),
        art: {
          kit: "sheet",
          title: t("Trading with the trend", "Trend ke saath trade"),
          rows: [
            { left: t("Bitcoin: worked", "Bitcoin: chala"), right: share(facts.BTCUSDT.followingTrendWorked), ink: "up" },
            { left: t("Bitcoin: failed", "Bitcoin: fail"), right: share(facts.BTCUSDT.followingTrendFailed), ink: "down" },
            { left: t("Ethereum: worked", "Ethereum: chala"), right: share(facts.ETHUSDT.followingTrendWorked), ink: "up" },
            { left: t("Ethereum: failed", "Ethereum: fail"), right: share(facts.ETHUSDT.followingTrendFailed), ink: "down" },
            { left: t("Cost of each trade", "Har trade ka kharcha"), right: "0.30%", ink: "gold", beat: 1 },
          ],
          mark: [{ beat: 1, rows: [4], as: "ring" }],
        },
      },
      {
        part: 3,
        flood: "green",
        beats: [t("28 September 2025: rising on 4 hours, falling on 1 day. Both are true.", "28 September 2025: 4-hour par chadh raha, 1-day par gir raha. Dono sach.")],
        alt: t("Bitcoin at the same moment on two charts. On the 4-hour chart the last days climb to $112,164. On the 1-day chart the price has come down from about $117,000. By the same two checks one is rising and the other falling.", "Ek hi waqt ka Bitcoin, do chart par. 4-hour chart par aakhri din $112,164 tak chadhe. 1-day chart par price lagbhag $117,000 se neeche aaya. Wahi do check: ek chadh raha, doosra gir raha."),
        hand: t("Drag to switch the chart", "Chart badalne ke liye kheencho"),
        tag: t("Bitcoin, September 2025", "Bitcoin, September 2025"),
        art: { kit: "swipe", left: { name: t("4 hours: rising", "4 ghante: upar"), chart: { candles: coin.slice(118), alt: "" } }, right: { name: t("1 day: falling", "1 din: neeche"), chart: { candles: days(coin.slice(5)), alt: "" } }, drag: t("Compare the two charts", "Dono chart milao") },
      },
      {
        part: 4,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("Trading a market that goes nowhere. One trade of ₹25,000 costs ₹75.", "Aise market mein trade jo kahin nahi ja raha. ₹25,000 ka ek trade, ₹75 kharcha."), t("Four of them, and you paid ₹300 to stand still.", "Aise chaar, aur khade rehne ke ₹300 de diye.")],
        alt: t("Four trades of ₹25,000 in a sideways week. The market gave ₹0. Costs of 0.30% took ₹75 each time, ₹300 in total.", "Sideways hafte mein ₹25,000 ke chaar trade. Market ne diya ₹0. 0.30% kharcha har baar ₹75, total ₹300."),
        tag: "Example",
        art: {
          kit: "stacks",
          top: 300,
          stacks: [
            { name: t("The market gave you", "Market ne diya"), ink: "plain", at: [0] },
            { name: t("You paid in costs", "Tumne kharcha diya"), ink: "down", at: [75, 300], note: [t("1 trade", "1 trade"), t("4 trades", "4 trade")] },
          ],
        },
      },
    ],
  };
};
export default board;
