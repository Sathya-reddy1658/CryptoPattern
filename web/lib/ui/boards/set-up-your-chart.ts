import type { Board } from "../board-types";
import { walkThrough } from "../walk";
import { average } from "./pieces";

const board = (t: (en: string, hi: string) => string): Board => {
  // Twenty candles before the picture starts, so every line already runs at its left edge.
  const before = 20;
  const long = walkThrough([118, 111, 115, 105, 110, 104, 114, 106, 112, 121], 6, 45);
  const candles = long.slice(before);
  // Five averages, and two bands around a slow one: nine lines, all worked out from the same closes.
  const noodles = ([[3, 0], [6, 0], [9, 0], [13, 0], [18, 0], [10, 3], [10, -3], [16, 6], [16, -6]] as const).flatMap(([n, off], i) =>
    average(long, n, (["gold", "down", "plain", "room"] as const)[i % 4])
      .filter((l) => l.from[0] >= before)
      .map((l) => ({ ...l, from: [l.from[0] - before, l.from[1] + off] as [number, number], to: [l.to[0] - before, l.to[1] + off] as [number, number] })),
  );
  // On a normal scale the second doubling is 50,000 tall, the first 10,000.
  const doubles = walkThrough([10_000, 20_000, 50_000, 100_000], 8, 46);
  const inside = walkThrough([96.4, 98.6, 97.6, 101.2, 100.4, 99.2], 4, 21);
  return {
    hook: {
      alt: t("The same candles twice. On the left they lie buried under nine coloured lines. On the right the lines are gone, and you see at once that the price climbs.", "Wahi candle do baar. Left mein nau rang ki line ke neeche dabi hui. Right mein line gayab, aur turant dikhta hai ki price chadh raha hai."),
      hand: t("Drag the line to clear the chart", "Line kheencho, chart saaf"),
      tag: "Example",
      art: { kit: "swipe", left: { name: t("Nine lines", "Nau line"), chart: { candles, lines: noodles, alt: "" } }, right: { name: t("None", "Ek bhi nahi"), chart: { candles, alt: "" } }, drag: t("Pull the line across the chart", "Line ko chart par kheencho") },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        words: "right",
        beats: [t("Most indicators are sums made from the same price. Move it, and they all move.", "Zyada tar indicator usi price se bante hain. Price hila, to sab hile.")],
        term: ["Indicator", t("a line worked out from past prices and volume", "purane price aur volume se nikaali hui line")],
        alt: t("The price line and five indicator lines worked out from it. The price drops 7% and all five turn down with it. Nine of them would still be one opinion.", "Price ki line aur usse nikaali paanch indicator line. Price 7% gira to paanchon saath mudi. Nau bhi hon to salah ek hi hai."),
        hand: t("Drag the price", "Price kheencho"),
        tag: "Example",
        art: { kit: "tether", big: "Price", small: [0.98, 1, 0.94, 0.97, 0.92].map((pull, i) => ({ name: `Line ${i + 1}`, pull, show: t("same", "same") })), grip: { label: t("Price moves", "Price hila"), min: -10, max: 10, start: -7, show: "{n}%" } },
      },
      {
        part: 1,
        flood: "gold",
        beats: [t("What you look at: one pair, candles, two zoom levels.", "Kya dekhna hai: ek pair, candle, do timeframe."), t("What helps you read it: volume and one average.", "Padhne mein madad: volume aur ek average."), t("India time, then save. Now stop touching it.", "India ka time, phir save. Ab haath hatao.")],
        term: [t("Pair", "Pair"), t("what you trade, and what you pay with", "kya khareedte ho, aur kis paise se")],
        alt: t("A checklist of seven settings, ticked one after another: BTC/USDT, candles, 1 day and 4 hours, volume on, one average of 20 candles, India time, saved as a template.", "Saat setting ki list, ek ek karke tick: BTC/USDT, candle, 1 din aur 4 ghante, volume on, 20 candle ka ek average, India time, template save."),
        art: {
          kit: "sheet",
          title: t("My chart", "Mera chart"),
          rows: [
            { left: "Pair", right: "BTC/USDT" },
            { left: "Type", right: t("Candles", "Candle") },
            { left: "Timeframe", right: t("1 day + 4 hours", "1 din + 4 ghante") },
            { left: "Volume", right: "On", beat: 1 },
            { left: t("Average", "Average"), right: t("20 candles", "20 candle"), beat: 1 },
            { left: t("Clock", "Ghadi"), right: "UTC+5:30", beat: 2 },
            { left: "Template", right: t("Saved", "Save"), beat: 2 },
          ],
          mark: [{ beat: 0, rows: [0, 1, 2], as: "tick" }, { beat: 1, rows: [3, 4], as: "tick" }, { beat: 2, rows: [5, 6], as: "tick" }],
        },
      },
      {
        part: 2,
        flood: "night",
        words: "right",
        kind: "try",
        beats: [t("The gold slice is the candle still being made. It only counts when its time is up.", "Sunehra hissa woh candle hai jo abhi ban rahi hai. Time poora hone par hi pakki.")],
        alt: t("A 24-hour clock in India time, cut into six 4-hour candles. They close at 1:30, 5:30 and 9:30, morning and evening. At 6 pm the running candle closes at 9:30 pm.", "India time ki 24 ghante ki ghadi, chhe 4-ghante ki candle mein kati. Band hoti hain 1:30, 5:30 aur 9:30 par, subah bhi, shaam bhi. 6 pm wali candle 9:30 pm par band hogi."),
        hand: t("Turn the clock. When is your candle done?", "Ghadi ghumao. Tumhari candle kab band?"),
        art: {
          kit: "clock",
          slices: [1.5, 5.5, 9.5, 13.5, 17.5, 21.5].map((from) => {
            const to = (from + 4) % 24;
            const time = `${Math.floor(to) % 12}:30 ${to < 12 ? "am" : "pm"}`;
            return { from, to, name: t(`Closes at ${time}`, `Band hogi ${time}`) };
          }),
          words: { now: t("Time", "Time"), india: "India" },
        },
      },
      {
        part: 3,
        flood: "green",
        beats: [t("From 10,000 to 20,000. Your money doubled.", "10,000 se 20,000. Paisa double."), t("From 50,000 to 1,00,000. Doubled again, but it looks five times taller.", "50,000 se 1,00,000. Phir double, par dikhta paanch guna lamba.")],
        term: [t("Log scale", "Log scale"), t("a setting that draws every doubling at the same height", "aisi setting jisme har double ki height barabar")],
        alt: t("A price chart on a normal scale. The step from 50,000 to 1,00,000 is five times taller than the one from 10,000 to 20,000, though both doubled your money. A log scale would draw both at the same height.", "Normal scale wala chart. 50,000 se 1,00,000 wali chadhaai 10,000 se 20,000 wali se paanch guna lambi, jabki dono baar paisa double hua. Log scale dono ko barabar dikhata hai."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [8, 24],
          chart: {
            candles: doubles,
            zones: [
              { low: 10_000, high: 20_000, from: 0, to: 7, label: t("Doubled", "Double"), tone: "gold" },
              { low: 50_000, high: 100_000, from: 16, to: 23, label: t("Doubled", "Double"), tone: "gold" },
            ],
            alt: "",
          },
          showAt: { zones: [0, 1] },
        },
      },
      {
        part: 4,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("8:50 pm. The price is above the line. Pooja buys for ₹15,000.", "Raat 8:50. Price line ke upar. Imran ne ₹15,000 ka coin le liya."), t("9:30 pm. The candle closes, back under the line.", "9:30. Candle band hui, wapas line ke neeche."), t("Out 2% lower: ₹300 gone, plus ₹45 in costs.", "2% neeche nikla: ₹300 gaye, upar se ₹45 kharcha.")],
        alt: t("The price climbs over a line and Pooja buys ₹15,000 at 8:50 pm. By 9:30 pm the candle has closed under the line. She sells 2% lower: ₹300 plus ₹45 in costs, ₹345 lost.", "Price line ke upar gaya aur Imran ne 8:50 par ₹15,000 ka coin liya. 9:30 tak candle line ke neeche band. 2% neeche becha: ₹300 aur ₹45 kharcha, kul ₹345 gaye."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [12, 20],
          chart: {
            candles: inside,
            levels: [{ price: 100.1, label: t("The line", "Line"), tone: "gold" }, { price: 99.18, label: "−₹345", tone: "down", from: 12 }],
            marks: [{ at: 11, text: t("8:50 buys", "8:50 khareeda") }, { at: 19, text: t("9:30 closed", "9:30 band"), below: true }],
            alt: "",
          },
          showAt: { levels: [0, 2], marks: [0, 1] },
        },
      },
      {
        part: 5,
        flood: "room",
        beats: [t("Set one alert at a price you care about. The rest of the day is yours.", "Jo price maayne rakhe, wahan ek alert. Baaki din tumhara.")],
        term: ["Alert", t("the app calls you when a price is reached", "price wahan pahunche to app bata deta hai")],
        alt: t("The 1,440 minutes of a day as squares. With an alert you look for one of them and the other 1,439 are yours. Staring takes all of them.", "Din ke 1,440 minute, chhote khaanon mein. Alert ho to ek minute dekhna hai, baaki 1,439 tumhare. Ghoorna saare le leta hai."),
        hand: t("Tap: alert or staring", "Tap karo: alert ya ghoorna"),
        tag: "Example",
        art: {
          kit: "count",
          total: 1440,
          unit: t("minutes in a day", "minute, ek din mein"),
          sets: [
            { name: t("One alert", "Ek alert"), parts: [{ n: 1, ink: "gold", word: t("it rings, you look", "baja, tumne dekha") }, { n: 1439, ink: "up", word: t("yours", "tumhare") }] },
            { name: t("Staring", "Ghoorna"), parts: [{ n: 1440, ink: "down", word: t("on the chart", "chart par") }] },
          ],
        },
      },
    ],
  };
};
export default board;
