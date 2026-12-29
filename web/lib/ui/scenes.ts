import "server-only";
import academyEn from "@/content/en/copy/academy.json";
import academyHi from "@/content/hinglish/copy/academy.json";
import type { ChartData } from "@/components/chart/live-chart";
import type { Locale } from "@/lib/contracts";
import gaps from "@/study/gap-facts.json";
import facts from "@/study/lesson-facts.json";
import { realCase, shapeChart } from "./cases";
import type { Ohlc } from "./chart";
import { percent, rupees } from "./i18n";
import type { Scene } from "./scene-types";
import { getStudy } from "./study";
import { walkThrough } from "./walk";

const btc = facts.BTCUSDT;
const candle = (open: number, high: number, low: number, close: number): Ohlc => ({ open, high, low, close });

/**
 * The pictures for each lesson, in the order of `animations` in its frontmatter.
 * Tested numbers are read from study/. Everything else is an example and says so.
 */
export function lessonScenes(slug: string, locale: Locale): (Scene | null)[] {
  const t = (en: string, hi: string) => (locale === "en" ? en : hi);
  const example = t("Example", "Example");
  const copy = (locale === "en" ? academyEn : academyHi).patterns.page;
  const chart = (alt: string, c: Omit<ChartData, "alt" | "tag">, extra: Partial<Scene> = {}): Scene => ({ kind: "chart", chart: { ...c, alt, tag: example }, ...extra }) as Scene;
  const dots = (studyId: string): Scene | null => {
    const s = getStudy(studyId);
    if (!s || s.chanceRate == null) return null;
    return { kind: "dots", cases: s.sampleSize, worked: s.successRate, failed: s.failureRate, chance: s.chanceRate, words: { cases: copy.cases.toLowerCase(), worked: copy.worked, failed: copy.failed, unclear: copy.unclear, chance: copy.chance }, note: copy.period };
  };
  const real = (pattern: string): Scene | null => {
    const charts = [realCase(pattern, "failed", locale), realCase(pattern, "worked", locale)];
    if (!charts[0] || !charts[1]) return null;
    return { kind: "pair", charts: [{ name: copy.failed, chart: charts[0].chart }, { name: copy.worked, chart: charts[1].chart }] };
  };
  const [entry, stop, target] = [copy.entry, copy.stop, copy.target];
  const plan = (e: number, s: number, tp: number, from: number): ChartData["levels"] => [
    { price: tp, label: `${target} ₹${tp}`, tone: "up", from },
    { price: e, label: `${entry} ₹${e}`, tone: "gold", from },
    { price: s, label: `${stop} ₹${s}`, tone: "down", from },
  ];
  const after = (risk: number) => 50_000 * (1 - risk) ** 11;

  const all: Record<string, () => (Scene | null)[]> = {
    "reading-candles": () => [
      {
        kind: "build",
        low: 61000,
        high: 65000,
        start: { open: 64143, high: 64540, low: 61384, close: 64363 },
        words: { open: "Open", high: "High", low: "Low", close: "Close", green: t("Close above open: green", "Close open se upar: green"), red: t("Close below open: red", "Close open se neeche: red") },
        title: t("Bitcoin, 4 June 2026. Drag the four prices.", "Bitcoin, 4 June 2026. Chaaron price kheencho."),
      },
      {
        kind: "pair",
        charts: [
          { name: t("Fell first", "Pehle gira"), chart: { candles: walkThrough([64143, 62600, 61384, 63200, 64540, 64363], 4, 3), alt: t("Inside the candle: price falls first, then climbs.", "Candle ke andar: price pehle girta hai, phir chadhta hai."), tag: example } },
          { name: t("Rose first", "Pehle chadha"), chart: { candles: walkThrough([64143, 64540, 63000, 61384, 63100, 64363], 4, 8), alt: t("Inside the candle: price rises first, falls, then climbs back.", "Candle ke andar: price pehle chadhta hai, girta hai, phir lautta hai."), tag: example } },
        ],
        note: t("Two different roads. From outside, the same candle.", "Do alag raaste. Bahar se candle ek hi."),
      },
      chart(t("A candle that is green until the last ten minutes, then closes red.", "Candle aakhri das minute tak green, phir red close."), { candles: walkThrough([100, 104, 103, 107, 106, 96], 4, 5), levels: [{ price: 100, label: "Open", tone: "plain" }], marks: [{ at: 15, text: "3:50" }, { at: 19, text: "4:00", below: true }] }),
    ],
    "candlestick-patterns": () => [
      {
        kind: "pair",
        charts: [
          { name: t("After a fall: hammer", "Girne ke baad: hammer"), chart: { ...shapeChart("hammer", "Hammer", locale), levels: [] } },
          { name: t("After a rise: hanging man", "Chadhne ke baad: hanging man"), chart: { ...shapeChart("hanging-man", "Hanging man", locale), levels: [] } },
        ],
      },
      {
        kind: "pair",
        charts: [
          { name: "Engulfing", chart: { ...shapeChart("bullish-engulfing", "Bullish engulfing", locale), levels: [] } },
          { name: "Harami", chart: { ...shapeChart("bullish-harami", "Bullish harami", locale), levels: [] } },
        ],
      },
      { kind: "chart", chart: { ...shapeChart("morning-star", "Morning star", locale), levels: [] } },
      { kind: "lines", lines: [t("What came before it?", "Isse pehle kya hua?"), t("Is it at a place that matters?", "Kya jagah maayne rakhti hai?"), t("Has the candle closed?", "Candle close hui?"), t("Where is my exit?", "Mera exit kahan hai?")] },
    ],
    timeframes: () => {
      const cost = facts.settings.costs;
      return [
        {
          kind: "bars",
          title: t("Costs as a share of a normal candle", "Normal candle mein kharche ka hissa"),
          rows: [
            { label: t("1 day", "1 din"), value: cost / btc.medianRange["1d"], show: percent(cost / btc.medianRange["1d"]), tone: "gold" },
            { label: t("4 hours", "4 ghante"), value: cost / btc.medianRange["4h"], show: percent(cost / btc.medianRange["4h"]), tone: "down" },
          ],
        },
        {
          kind: "lines",
          title: t("4-hour candles close at, India time", "4-hour candle kab close hoti hai, India time"),
          lines: ["1:30 AM", "5:30 AM", "9:30 AM", "1:30 PM", "5:30 PM", "9:30 PM"],
          note: t("Tick the ones you are awake and free for.", "Jab aap jaage aur free ho, un par tick karo."),
        },
        {
          kind: "pair",
          charts: [
            { name: t("1 day", "1 din"), chart: { candles: walkThrough([80, 92, 88, 104, 99, 116, 112], 4, 2), alt: t("Daily chart rising.", "Daily chart upar ja raha hai."), tag: example } },
            { name: t("4 hours", "4 ghante"), chart: { candles: walkThrough([116, 113, 114, 110, 112, 109, 112], 5, 9), alt: t("The last part zoomed in: small steps down.", "Aakhri hissa zoom karke: chhote kadam neeche."), tag: example } },
          ],
        },
      ];
    },
    volume: () => [
      {
        kind: "bars",
        title: t("Share of Bitcoin traded, India time", "Bitcoin trading ka hissa, India time"),
        rows: ([["0", "5:30 AM - 9:30 AM"], ["4", "9:30 AM - 1:30 PM"], ["8", "1:30 PM - 5:30 PM"], ["12", "5:30 PM - 9:30 PM"], ["16", "9:30 PM - 1:30 AM"], ["20", "1:30 AM - 5:30 AM"]] as const).map(([slot, label]) => {
          const v = btc.tradedValueShareByUtcSlot[slot];
          return { label, value: v, show: percent(v, 1), tone: slot === "12" ? ("gold" as const) : ("room" as const) };
        }),
      },
      {
        kind: "bars",
        title: t("The same breakout, two crowds", "Wahi breakout, do alag bheed"),
        rows: [
          { label: t("Busy breakout", "Bheed wala breakout"), value: 100, show: t("tall bar", "lambi bar"), tone: "up" },
          { label: t("Normal candle", "Normal candle"), value: 38, show: t("usual", "roz jaisi"), tone: "room" },
          { label: t("Quiet breakout", "Khaali breakout"), value: 14, show: t("tiny bar", "chhoti bar"), tone: "down" },
        ],
        note: example,
      },
      {
        kind: "bars",
        title: t("Your order next to the coin's whole day", "Coin ke poore din ke saamne aapka order"),
        rows: [
          { label: t("Traded all day", "Poore din ka trade"), value: 400_000, show: rupees(400_000), tone: "room" },
          { label: t("You", "Aap"), value: 40_000, show: rupees(40_000), tone: "down" },
        ],
        note: example,
      },
    ],
    "support-and-resistance": () => [
      chart(
        t("Two highs, 64 dollars apart, inside one shaded zone.", "Do high, 64 dollar ka fark, ek hi zone ke andar."),
        { candles: walkThrough([64200, 65809, 63740, 65745, 64600], 6, 4), zones: [{ low: 65500, high: 65950, from: 4, tone: "gold", label: t("Zone", "Zone") }], marks: [{ at: 11, text: "$63,740", below: true }] },
      ),
      chart(t("Price turning several times at a floor and a ceiling.", "Price floor aur ceiling par kai baar mudta hai."), {
        candles: walkThrough([104, 110, 100, 109, 100.5, 110.5, 103], 5, 12),
        zones: [{ low: 108.6, high: 111, from: 3, tone: "down", label: "Resistance" }, { low: 99, high: 101.2, from: 8, tone: "up", label: "Support" }],
      }),
      { kind: "chart", chart: realCase("double-top", "failed", locale)?.chart ?? shapeChart("double-top", "Double top", locale) },
    ],
    trends: () => [
      chart(t("A rising chart with a point ten candles back marked.", "Upar jaata chart, das candle pehle ka nishaan."), {
        candles: walkThrough([100, 106, 103, 111, 108, 117], 5, 6),
        marks: [{ at: 14, text: t("10 candles ago", "10 candle pehle"), below: true }, { at: 24, text: t("Now: rising", "Abhi: rising") }],
        lines: [{ from: [2, 101], to: [24, 111], tone: "gold" }],
      }),
      {
        kind: "bars",
        title: t("Bitcoin's 4-hour candles since 2017", "2017 se Bitcoin ki 4-hour candles"),
        rows: [
          { label: "Rising", value: btc.trend4h.rising, show: percent(btc.trend4h.rising, 1), tone: "up" },
          { label: "Falling", value: btc.trend4h.falling, show: percent(btc.trend4h.falling, 1), tone: "down" },
          { label: "Neither", value: btc.trend4h.neither, show: percent(btc.trend4h.neither, 1), tone: "plain" },
        ],
      },
      {
        kind: "pair",
        charts: [
          { name: t("4 hours: falling", "4 ghante: falling"), chart: { candles: walkThrough([118, 114, 116, 111, 113, 109], 5, 3), alt: t("Four-hour chart falling.", "Chaar ghante ka chart neeche."), tag: example } },
          { name: t("1 day: rising", "1 din: rising"), chart: { candles: walkThrough([82, 95, 90, 106, 101, 118, 109], 4, 7), alt: t("Daily chart rising.", "Daily chart upar."), tag: example } },
        ],
      },
    ],
    trendlines: () => [
      chart(t("A line under two rising lows, touched a third time.", "Do uthte low ke neeche line, teesri baar chhui gayi."), {
        candles: walkThrough([104, 100, 109, 104, 114, 108, 118], 5, 10),
        lines: [{ from: [4, 99.6], to: [29, 109.6], tone: "gold" }],
        marks: [{ at: 4, text: "1", below: true }, { at: 14, text: "2", below: true }, { at: 24, text: "3", below: true }],
      }),
      chart(t("The line keeps moving: 100, then 106, then 110 on day 21.", "Line chalti rehti hai: 100, phir 106, phir din 21 par 110."), {
        candles: walkThrough([100, 108, 106, 118], 7, 13),
        lines: [{ from: [0, 100], to: [20, 110], tone: "gold" }],
        marks: [{ at: 0, text: "₹100", below: true }, { at: 12, text: "₹106", below: true }, { at: 20, text: t("Day 21: line at ₹110", "Din 21: line ₹110 par") }],
      }),
      { kind: "lines", title: t("Check your own line", "Apni line check karo"), lines: [t("I did not skip a wick", "Maine koi wick nahi chhodi"), t("My points have space between them", "Mere points ke beech jagah hai"), t("I did not redraw it after a break", "Tootne ke baad dobara nahi kheenchi")] },
      {
        kind: "pair",
        charts: [
          { name: t("It kept falling", "Girta gaya"), chart: { candles: walkThrough([100, 108, 104, 112, 107, 101, 96], 5, 14), lines: [{ from: [0, 99], to: [27, 110], tone: "gold" }], alt: t("Price closes under the line and keeps falling.", "Price line ke neeche close hota hai aur girta rehta hai."), tag: example } },
          { name: t("It came back", "Laut aaya"), chart: { candles: walkThrough([100, 108, 104, 112, 107, 114, 119], 5, 15), lines: [{ from: [0, 99], to: [27, 110], tone: "gold" }], alt: t("Price dips under the line and returns.", "Price line ke neeche jaakar laut aata hai."), tag: example } },
        ],
      },
    ],
    "market-structure": () => [
      chart(t("Higher highs and higher lows, then the pattern flips.", "Oonche high aur oonche low, phir ulta."), {
        candles: walkThrough([100, 109, 104, 116, 110, 113, 103], 5, 16),
        marks: [{ at: 4, text: "HH" }, { at: 9, text: "HL", below: true }, { at: 14, text: "HH" }, { at: 19, text: "HL", below: true }, { at: 24, text: "LH" }, { at: 29, text: "LL", below: true }],
      }),
      chart(t("A peak that can only be named five candles later.", "Peak jiska naam paanch candle baad hi pata chalta hai."), {
        candles: walkThrough([100, 112, 106], 5, 17),
        marks: [{ at: 4, text: t("Peak", "Peak") }, { at: 9, text: t("Now you know: 20 hours later", "Ab pata chala: 20 ghante baad"), below: true }],
      }),
      { kind: "chart", chart: realCase("symmetrical-triangle", "failed", locale)?.chart ?? shapeChart("symmetrical-triangle", "Symmetrical triangle", locale) },
      chart(t("A close below the last swing low.", "Aakhri swing low ke neeche close."), {
        candles: walkThrough([88, 98, 94, 106, 93, 90], 5, 18),
        levels: [{ price: 94, label: t("Last low", "Aakhri low"), tone: "gold", from: 9 }],
        marks: [{ at: 24, text: t("Reason gone", "Wajah khatam"), below: true }],
      }),
    ],
    "entries-stops-targets": () => [
      chart(t("Stop first, then entry, then targets.", "Pehle stop, phir entry, phir targets."), {
        candles: walkThrough([104, 98, 102, 97.5, 100], 6, 19),
        levels: [
          { price: 114, label: "TP3 ₹114", tone: "up", from: 23 },
          { price: 108, label: "TP2 ₹108", tone: "up", from: 22 },
          { price: 104, label: "TP1 ₹104", tone: "up", from: 21 },
          { price: 100, label: `${entry} ₹100`, tone: "gold", from: 18 },
          { price: 96, label: `${stop} ₹96`, tone: "down", from: 12 },
        ],
      }),
      {
        kind: "bars",
        title: t("How much of the trade is still open", "Trade ka kitna hissa abhi khula hai"),
        rows: [
          { label: t("Entry", "Entry"), value: 100, show: "100%", tone: "gold" },
          { label: t("After TP1, stop at entry", "TP1 ke baad, stop entry par"), value: 50, show: "50%", tone: "up" },
          { label: t("After TP2, stop at TP1", "TP2 ke baad, stop TP1 par"), value: 25, show: "25%", tone: "up" },
          { label: t("After TP3", "TP3 ke baad"), value: 0, show: "0%", tone: "up" },
        ],
      },
      {
        kind: "bars",
        title: t("Four endings of the same trade", "Ek hi trade ke chaar ant"),
        rows: [
          { label: t("Stop first", "Pehle stop"), value: 430, show: "−₹430", tone: "down" },
          { label: t("TP1, back to entry", "TP1, phir entry"), value: 170, show: "+₹170", tone: "up" },
          { label: t("TP2, back to TP1", "TP2, phir TP1"), value: 470, show: "+₹470", tone: "up" },
          { label: t("All three", "Teeno target"), value: 720, show: "+₹720", tone: "up" },
        ],
        note: example,
      },
      { kind: "lines", title: t("Before you place it", "Lagaane se pehle"), lines: [t("My stop order is placed", "Mera stop order laga hai"), t("I will not move it away", "Main use door nahi karunga"), t("I will not close just because it is green", "Sirf green dekhkar band nahi karunga")] },
    ],
    "risk-and-position-size": () => [
      { kind: "size", risk: 500, costs: 0.003, words: { trade: t("Trade size", "Trade ka size"), loss: t("Loss if wrong", "Galat hue toh loss"), stop: t("Stop distance", "Stop ki doori") }, title: t("Drag the stop. The trade changes. The loss doesn't.", "Stop kheencho. Trade badalta hai. Loss nahi.") },
      {
        kind: "bars",
        title: t("₹50,000 after 11 losses in a row", "Lagataar 11 loss ke baad ₹50,000"),
        rows: ([0.01, 0.05, 0.1] as const).map((r, i) => ({ label: t(`${r * 100}% per trade`, `Har trade ${r * 100}%`), value: after(r), show: rupees(after(r)), tone: (["up", "gold", "down"] as const)[i] })),
      },
      {
        kind: "bars",
        title: t("What you need to get back", "Wapas aane ke liye kitna chahiye"),
        rows: [0.1, 0.25, 0.5, 0.8].map((lost) => ({ label: t(`After losing ${percent(lost)}`, `${percent(lost)} loss ke baad`), value: 1 / (1 - lost) - 1, show: `+${percent(1 / (1 - lost) - 1)}`, tone: lost >= 0.5 ? ("down" as const) : ("gold" as const) })),
      },
    ],
    "leverage-and-liquidation": () => {
      const falls = btc.dayFellFromOpenBy;
      const days: Scene = {
        kind: "days",
        total: btc.days,
        stops: [
          { leverage: 5, move: 0.2, days: falls["20pct"].days },
          { leverage: 10, move: 0.1, days: falls["10pct"].days },
          { leverage: 20, move: 0.05, days: falls["5pct"].days },
          { leverage: 25, move: 0.04, days: falls["4pct"].days },
          { leverage: 50, move: 0.02, days: falls["2pct"].days },
          { leverage: 100, move: 0.01, days: falls["1pct"].days },
        ],
        words: {
          leverage: "Leverage",
          result: t("A {move} fall is about enough to empty a buy trade. Bitcoin fell that far from its opening price on {days} of {total} days.", "{move} ki giraawat buy trade ko lagbhag khaali kar deti hai. Bitcoin {total} mein se {days} din apne opening price se itna gira."),
        },
      };
      return [
        {
          kind: "bars",
          title: t("How far price can fall before you are out", "Aapke bahar hone se pehle price kitna gir sakta hai"),
          rows: [2, 5, 10, 20, 50].map((x) => ({ label: `${x}x`, value: 1 / x, show: t(`about ${percent(1 / x)}`, `lagbhag ${percent(1 / x)}`), tone: x >= 20 ? ("down" as const) : ("gold" as const) })),
          note: t("Exchanges close you slightly earlier than this.", "Exchange aapko isse thoda pehle hi band kar deta hai."),
        },
        days,
        chart(t("Price dips 5 percent, the 20x trade is closed, then price climbs.", "Price 5 percent girta hai, 20x trade band, phir price chadhta hai."), {
          candles: walkThrough([100, 101, 94.8, 99, 105, 111], 5, 20),
          levels: [{ price: 100, label: `${entry}`, tone: "gold" }, { price: 95, label: t("Closed out", "Bahar"), tone: "down" }],
          marks: [{ at: 9, text: t("20x ends here", "20x yahin khatam"), below: true }, { at: 23, text: t("You were right", "Aap sahi the") }],
        }),
        {
          kind: "bars",
          rows: [
            { label: t("Your money", "Aapka paisa"), value: 5000, show: rupees(5000), tone: "room" },
            { label: t("The trade at 20x", "20x par trade"), value: 100_000, show: rupees(100_000), tone: "down" },
          ],
          note: t("The cost is charged on the big bar: ₹300.", "Kharcha badi bar par lagta hai: ₹300."),
        },
      ];
    },
    "trading-psychology": () => [
      chart(t("A stop that was moved lower, and the bigger loss that followed.", "Stop neeche khiska, aur loss bada hua."), {
        candles: walkThrough([100, 97, 98.5, 94.5, 95.5, 91.5], 5, 21),
        levels: [{ price: 100, label: `${entry} ₹100`, tone: "gold" }, { price: 94, label: t("Stop ₹94", "Stop ₹94"), tone: "down" }, { price: 92, label: t("Moved: ₹92", "Khiska: ₹92"), tone: "down", from: 15 }],
      }),
      { kind: "toss", words: { run: t("Longest run of one side: {n} in a row. Nobody cheated.", "Ek hi side lagataar: {n} baar. Kisi ne cheating nahi ki."), again: t("Toss 100 again", "100 phir se uchhalo") }, title: t("100 fair coin tosses", "100 baar imaandaar sikka") },
      chart(t("A flat, quiet chart where nothing happens.", "Shaant chart jahan kuch nahi ho raha."), { candles: walkThrough([100, 101, 99.6, 100.6, 99.8, 100.4], 6, 22), levels: [{ price: 92, label: " ", tone: "plain" }, { price: 108, label: " ", tone: "plain" }] }, { note: t("Doing nothing here is a decision too.", "Yahan kuch na karna bhi ek faisla hai.") }),
    ],
    "chart-patterns": () => [
      {
        kind: "pair",
        charts: [
          { name: t("Rest", "Aaram"), chart: { ...shapeChart("bull-flag", "Bull flag", locale), levels: [] } },
          { name: t("Turn", "Mod"), chart: { ...shapeChart("double-bottom", "Double bottom", locale), levels: [] } },
          { name: t("Squeeze", "Dabaav"), chart: { ...shapeChart("symmetrical-triangle", "Symmetrical triangle", locale), levels: [] } },
        ],
      },
      { kind: "chart", chart: shapeChart("bull-flag", "Bull flag", locale) },
      { kind: "chart", chart: shapeChart("double-bottom", "Double bottom", locale) },
      chart(t("Double bottom with its height copied above the neckline.", "Double bottom, uski height neckline ke upar copy."), {
        candles: walkThrough([104, 90, 100, 90.3, 101, 106], 5, 23),
        levels: [{ price: 110, label: `${target} ₹110`, tone: "up", from: 19 }, { price: 101, label: `${entry} ₹101`, tone: "gold", from: 19 }, { price: 89, label: `${stop} ₹89`, tone: "down", from: 14 }],
        marks: [{ at: 4, text: "₹90", below: true }, { at: 14, text: "₹90", below: true }],
      }),
    ],
    "breakouts-and-retests": () => [
      chart(t("A wick pokes through the zone, then a later candle closes beyond it.", "Ek wick zone ke paar jaati hai, phir ek candle uske paar close hoti hai."), {
        candles: [...walkThrough([92, 99, 95, 98], 4, 24), candle(98, 103, 97.5, 98.6), candle(98.6, 99.6, 97, 98), candle(98, 99.5, 97.6, 99.2), candle(99.2, 104.4, 99, 104)],
        zones: [{ low: 99.4, high: 101, from: 3, tone: "gold" }],
        marks: [{ at: 12, text: t("Poke", "Chhua") }, { at: 15, text: "Close" }],
      }),
      {
        kind: "pair",
        charts: [
          { name: t("Chase", "Peeche bhaago"), chart: { candles: walkThrough([95, 99, 97, 104, 100.5, 109], 5, 25), levels: plan(104, 97, 111, 14), alt: t("Buying the breakout at 104 with a wide stop.", "104 par breakout kharida, stop door."), tag: example } },
          { name: "Retest", chart: { candles: walkThrough([95, 99, 97, 104, 100.5, 109], 5, 25), levels: plan(100.5, 97, 111, 19), alt: t("Buying the return to 100.50 with a tighter stop.", "100.50 par wapsi pe kharida, stop paas."), tag: example } },
        ],
      },
      real("breakout-retest"),
      dots("breakout-retest-4h"),
    ],
    indicators: () => {
      const rsi = getStudy("rsi-30-70-4h");
      return [
        chart(t("An average line following price, always a little late.", "Average line price ke peeche, hamesha thodi late."), { candles: walkThrough([100, 112, 104, 96, 108], 6, 26), lines: [{ from: [4, 101], to: [11, 108.5], tone: "gold" }, { from: [11, 108.5], to: [19, 101], tone: "gold" }, { from: [19, 101], to: [23, 103], tone: "gold" }] }),
        {
          kind: "bars",
          title: "RSI: 100 × 3 ÷ (3 + 1) = 75",
          rows: [
            { label: t("Average gain", "Average gain"), value: 3, show: "₹3", tone: "up" },
            { label: t("Average loss", "Average loss"), value: 1, show: "₹1", tone: "down" },
          ],
        },
        rsi && dots("rsi-30-70-4h"),
        { kind: "lines", title: t("Keep only what changes a decision", "Sirf woh rakho jo faisla badle"), lines: [t("Candles", "Candles"), t("One average, 20", "Ek average, 20"), "ATR", "Volume"] },
      ];
    },
    liquidity: () => [
      chart(t("Three lows with a zone of stop orders just below them.", "Teen low, unke theek neeche stop orders ka zone."), {
        candles: walkThrough([106, 100, 107, 100.2, 106, 100.1, 104], 5, 27),
        zones: [{ low: 98, high: 99.6, from: 4, tone: "down", label: t("Stops pile up here", "Stops yahan jama") }],
      }),
      real("liquidity-sweep"),
      {
        kind: "pair",
        charts: [
          { name: t("Sweep", "Sweep"), chart: { candles: [...walkThrough([108, 100, 106, 101], 5, 28), candle(101, 101.6, 96, 102), ...walkThrough([102, 108], 5, 4)], levels: [{ price: 99.6, label: t("Old low", "Purana low"), tone: "gold", from: 4 }], alt: t("Price dips under the low and closes back above it.", "Price low ke neeche jaakar wapas upar close hota hai."), tag: example } },
          { name: t("Real break", "Asli break"), chart: { candles: [...walkThrough([108, 100, 106, 101], 5, 28), candle(101, 101.6, 96, 96.8), ...walkThrough([96.8, 91], 5, 4)], levels: [{ price: 99.6, label: t("Old low", "Purana low"), tone: "gold", from: 4 }], alt: t("Price closes below the low and keeps falling.", "Price low ke neeche close hota hai aur girta hai."), tag: example } },
        ],
      },
      { kind: "size", risk: 500, costs: 0.003, words: { trade: t("Trade size", "Trade ka size"), loss: t("Loss if wrong", "Galat hue toh loss"), stop: t("Stop distance", "Stop ki doori") }, title: t("More room for the stop, smaller trade", "Stop ko zyada jagah, trade chhota") },
    ],
    "order-blocks": () => [
      chart(t("The last red candle before a strong push up, stretched into a zone.", "Tez upar jaane se pehle ki aakhri red candle, zone ban gayi."), {
        candles: [...walkThrough([100, 102, 99.5, 100.6], 4, 29), candle(100.6, 101, 98.6, 99), ...walkThrough([99, 112, 110, 101.5, 108], 4, 30)],
        zones: [{ low: 98.6, high: 101, from: 12, tone: "gold", label: "Order block" }],
      }),
      {
        kind: "pair",
        charts: [
          { name: t("Strong push", "Tez dhakka"), chart: { candles: walkThrough([100, 99, 113, 111], 5, 31), zones: [{ low: 98, high: 100, from: 3, tone: "gold" }], alt: t("A strong move away from the zone.", "Zone se tez move."), tag: example } },
          { name: t("Sleepy drift", "Sust chaal"), chart: { candles: walkThrough([100, 99, 101.5, 100.8, 102], 5, 32), zones: [{ low: 98, high: 100, from: 3, tone: "plain" }], alt: t("A slow drift away from the zone.", "Zone se dheemi chaal."), tag: example } },
        ],
      },
      real("order-block"),
      dots("order-block-4h"),
    ],
    "fair-value-gaps": () => {
      const filled = gaps.fullyFilled;
      return [
        chart(t("Three candles. The space between the first and third is the gap.", "Teen candle. Pehli aur teesri ke beech ki jagah gap hai."), {
          candles: [candle(97, 100, 96, 99), candle(99, 106, 98.6, 105.4), candle(105.4, 108, 103, 107)],
          zones: [{ low: 100, high: 103, from: 0, tone: "room", label: "Gap: ₹100 - ₹103" }],
          marks: [{ at: 0, text: "1" }, { at: 1, text: "2" }, { at: 2, text: "3" }],
        }),
        {
          kind: "bars",
          title: t(`${gaps.gaps.toLocaleString("en-IN")} gaps. How many were filled?`, `${gaps.gaps.toLocaleString("en-IN")} gaps. Kitne bhare?`),
          rows: ([["10", filled["10"]], ["30", filled["30"]], ["100", filled["100"]]] as const).map(([n, v]) => ({ label: t(`Within ${n} candles`, `${n} candle ke andar`), value: v, show: percent(v, 1), tone: "room" as const })),
        },
        real("fair-value-gap"),
        dots("fair-value-gap-4h"),
      ];
    },
    "backtest-and-practice": () => [
      {
        kind: "hide",
        chart: { candles: walkThrough([100, 108, 103, 112, 107, 118, 111, 104, 109], 5, 33), alt: t("A chart with its right side covered.", "Chart jiska right side dhaka hai."), tag: example },
        words: { next: t("Show one candle", "Ek candle dikhao"), reset: t("Cover it again", "Phir se dhako") },
        title: t("Take it or skip it? Decide before each candle.", "Lena hai ya chhodna? Har candle se pehle socho."),
      },
      { kind: "lines", title: t("Write these for every case", "Har case ke liye yeh likho"), lines: [t("Date", "Date"), entry, stop, target, t("Result, losers too", "Result, loss bhi")] },
      {
        kind: "bars",
        rows: [
          { label: t("Profit before costs", "Kharche se pehle profit"), value: 500, show: "₹500", tone: "up" },
          { label: t("Costs of 30 trades", "30 trades ka kharcha"), value: 360, show: "₹360", tone: "down" },
          { label: t("What is left", "Jo bacha"), value: 140, show: "₹140", tone: "gold" },
        ],
      },
      { kind: "toss", words: { run: t("Longest run of one side: {n} in a row, by luck alone.", "Ek hi side lagataar: {n} baar, sirf kismat se."), again: t("Toss again", "Phir se uchhalo") }, title: t("Luck makes patterns too", "Kismat bhi pattern banati hai") },
    ],
    "trading-plan": () => [
      { kind: "lines", title: t("Tick what you can already answer", "Jiska jawab pata hai, us par tick"), lines: [t("What I trade", "Kya trade karta hoon"), t("When I look", "Kab dekhta hoon"), t("I enter only if", "Entry sirf tab"), t("I exit with a loss if", "Loss mein exit tab"), t("I exit otherwise if", "Warna exit tab"), t("I risk per trade", "Har trade par risk"), t("I stop for the day if", "Din ke liye band tab"), t("I do nothing if", "Kuch nahi karunga agar")] },
      { kind: "lines", title: t("Could a friend follow it without calling you?", "Kya dost bina phone kiye follow kar lega?"), lines: [t("It has a number or a price", "Isme number ya price hai"), t("It has a time", "Isme time hai"), t("It does not need my mood", "Mere mood ki zaroorat nahi")] },
      chart(t("Thirty flat candles, then the time limit ends the trade.", "Tees seedhi candle, phir time limit trade band karti hai."), { candles: walkThrough([100, 101.4, 99.4, 101, 99.8, 100.4], 6, 34), levels: [{ price: 106, label: target, tone: "up" }, { price: 94, label: stop, tone: "down" }], marks: [{ at: 29, text: t("Candle 30: out", "Candle 30: bahar") }] }),
    ],
  };
  return all[slug]?.() ?? [];
}
