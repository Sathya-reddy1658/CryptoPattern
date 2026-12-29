import type { Board } from "../board-types";
import { walkThrough } from "../walk";
import { real } from "./pieces";

const board = (t: (en: string, hi: string) => string): Board => {
  const room = walkThrough([104, 110, 100, 109, 100.5, 110.5, 103], 5, 12);
  // 23 to 27 July 2026: the highs of 24 and 27 July stand at 7 and 25.
  const highs = real("double-top", "failed", 13, 42);
  // 26 to 29 July 2026: the close under the dip stands at 11, the way back at 18.
  const fake = real("double-top", "failed", 32, 52);
  // The floor holds twice, breaks in the middle, and is reached from below twice.
  const flip = walkThrough([107, 100.4, 106, 100.3, 104.5, 96, 99.8, 94, 99.6, 92], 5, 27);
  return {
    hook: {
      alt: t("A price that turns down three times near ₹110 and turns up twice near ₹100. The turns never hit the same number. They fall inside two bands: resistance above, support below.", "Price teen baar ₹110 ke paas neeche muda aur do baar ₹100 ke paas upar. Number kabhi same nahi. Sab do patti ke andar: upar resistance, neeche support."),
      tag: "Example",
      art: {
        kit: "chart",
        upto: [room.length],
        chart: { candles: room, zones: [{ low: 108.6, high: 111, from: 0, tone: "down", label: t("Resistance: the ceiling", "Resistance: chhat") }, { low: 99, high: 101.2, from: 0, tone: "up", label: t("Support: the floor", "Support: farsh") }], alt: "" },
      },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        words: "right",
        beats: [t("Bitcoin turns down at $65,809. You draw a thin line there.", "Bitcoin $65,809 par muda. Tumne wahan patli line kheenchi."), t("Three days later it turns again, $64 lower. The line missed it.", "Teen din baad phir muda, $64 neeche. Line se chook gaya."), t("Draw a zone, and both turns are inside.", "Zone banao, to dono mod andar.")],
        term: ["Resistance", t("an area where rising prices stopped before", "ilaaka jahan chadhta price pehle ruka tha")],
        alt: t("Bitcoin's 4-hour chart, 23 to 27 July 2026. Two highs, $65,809 and $65,745, are $64 apart. A thin line at $65,809 misses the second one. A zone about half a normal candle thick holds both.", "Bitcoin ka 4-hour chart, 23 se 27 July 2026. Do high, $65,809 aur $65,745, fark $64. $65,809 wali patli line doosre se chook jaati hai. Aadhi aam candle jitna mota zone dono ko pakad leta hai."),
        tag: t("Bitcoin, 23 to 27 July 2026", "Bitcoin, 23 se 27 July 2026"),
        art: {
          kit: "chart",
          upto: [9, 30],
          chart: {
            candles: highs,
            levels: [{ price: 65_809, label: t("Thin line", "Patli line"), tone: "plain", from: 7 }],
            zones: [{ low: 65_520, high: 66_000, from: 7, tone: "gold", label: "Zone" }],
            marks: [{ at: 7, text: "$65,809" }, { at: 25, text: "$65,745" }],
            alt: "",
          },
          showAt: { zones: [2], marks: [0, 1] },
        },
      },
      {
        part: 1,
        flood: "gold",
        beats: [t("Step back until you see about three months.", "Itna zoom out karo ki teen mahine dikhein."), t("Mark only places where price turned at least twice.", "Sirf woh jagah jahan price kam se kam do baar muda."), t("Draw boxes. Three or four, then stop.", "Dabbe banao. Teen chaar, phir bas.")],
        alt: t("Three steps in order. One: a 4-hour or 1-day chart, about three months. Two: places where price clearly turned at least twice. Three: three or four boxes, no lines.", "Teen step. Ek: 4-hour ya 1-day chart, lagbhag teen mahine. Do: jahan price kam se kam do baar saaf muda. Teen: teen chaar dabbe, line nahi."),
        art: {
          kit: "road",
          stops: [
            { name: t("Zoom out", "Zoom out"), say: t("4-hour or 1-day chart, 3 months", "4-hour ya 1-day chart, 3 mahine") },
            { name: t("Find the turns", "Mod dhoondho"), say: t("at least two, some time apart", "kam se kam do, beech mein waqt") },
            { name: t("Draw a box", "Dabba banao"), say: t("not a line, and four at most", "line nahi, zyada se zyada chaar") },
          ],
        },
      },
      {
        part: 3,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("Price closes under the old low of $63,740. People sell.", "Price $63,740 wale purane low ke neeche band. Log bechte hain."), t("A day later it is back above. The stop is hit: ₹423 lost on ₹20,000.", "Ek din baad wapas upar. Stop laga: ₹20,000 par ₹423 gaye.")],
        term: ["Stop", t("the price where you admit you were wrong and get out", "woh price jahan galti maan ke nikal jaate ho")],
        alt: t("Bitcoin, 26 to 29 July 2026. Price closes at $63,344, under the old low of $63,740. In a little over a day it climbs back over $64,493, where the stop was. On ₹20,000 that false break cost about ₹423 with costs.", "Bitcoin, 26 se 29 July 2026. Price $63,344 par band, purane low $63,740 ke neeche. Ek din se thoda zyada mein $64,493 ke upar wapas, jahan stop tha. ₹20,000 par yeh natak kharche ke saath lagbhag ₹423 ka pada."),
        tag: t("Bitcoin, 26 to 29 July 2026", "Bitcoin, 26 se 29 July 2026"),
        art: {
          kit: "chart",
          upto: [12, 21],
          chart: {
            candles: fake,
            levels: [{ price: 63_740, label: t("Old low $63,740", "Purana low $63,740"), tone: "gold" }, { price: 64_493, label: "Stop $64,493", tone: "down", from: 11 }],
            marks: [{ at: 11, text: t("Sold $63,344", "Becha $63,344"), below: true }, { at: 18, text: t("Stop hit", "Stop laga") }],
            alt: "",
          },
          showAt: { levels: [0, 1], marks: [0, 1] },
        },
      },
      {
        part: 4,
        flood: "night",
        kind: "try",
        beats: [t("The floor breaks. Coming back from below, price meets it as a ceiling.", "Farsh toota. Neeche se wapas aaya to wahi jagah chhat ban gayi.")],
        term: [t("Role reversal", "Role reversal"), t("old support that starts to act as resistance", "purana support jo resistance ban jaaye")],
        alt: t("One chart, the same band near ₹100. In the first half price turns up from it twice. Then it breaks, and in the second half price reaches it from below twice and turns down. This can happen, it doesn't have to.", "Ek chart, ₹100 ke paas wahi patti. Pehle aadhe mein price do baar wahan se upar muda. Phir patti tooti, aur doosre aadhe mein do baar neeche se aakar wahin se gira. Aisa ho sakta hai, zaroori nahi."),
        hand: t("Drag: the same band as floor or ceiling", "Kheencho: wahi patti, farsh ya chhat"),
        tag: "Example",
        art: {
          kit: "swipe",
          left: { name: t("Floor", "Farsh"), chart: { candles: flip, zones: [{ low: 99.3, high: 101, from: 0, tone: "up" }], alt: "" } },
          right: { name: t("Ceiling", "Chhat"), chart: { candles: flip, zones: [{ low: 99.3, high: 101, from: 0, tone: "down" }], alt: "" } },
          drag: t("See the band as floor or as ceiling", "Patti ko farsh ya chhat dekho"),
        },
      },
    ],
  };
};
export default board;
