import type { Locale } from "@/lib/contracts";

const words = {
  en: {
    levels: [
      ["entry", "Where the trade starts", "entry"],
      ["stop", "Where it gives up, to keep the loss small", "stop"],
      ["target", "Where it takes some profit", "TP1, TP2, TP3"],
    ],
    long: ["This trade earns if the price goes up.", "long"],
    short: ["This trade earns if the price goes down.", "short"],
  },
  hinglish: {
    levels: [
      ["entry", "Yahan trade shuru hota hai", "entry"],
      ["stop", "Yahan haar maan lete hain, taaki loss chhota rahe", "stop"],
      ["target", "Yahan thoda profit lete hain", "TP1, TP2, TP3"],
    ],
    long: ["Price upar gaya to is trade mein kamai.", "long"],
    short: ["Price neeche gaya to is trade mein kamai.", "short"],
  },
};

/** What the lines in a trade chart mean, in their own colours: the meaning first, the trading word beside it. */
export function ChartKey({ side, locale }: { side: "long" | "short"; locale: Locale }) {
  const t = words[locale];
  return (
    <div className="chart-key">
      <p>
        {t[side][0]} <small>({t[side][1]})</small>
      </p>
      <ul>
        {t.levels.map(([of, meaning, word]) => (
          <li key={of} data-of={of}>
            {meaning} <small>({word})</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
