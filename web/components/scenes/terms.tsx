import type { Locale } from "@/lib/contracts";

const words = {
  en: [
    ["Entry", "where the trade starts."],
    ["Stop", "where it admits it was wrong and gets out."],
    ["TP1, TP2, TP3", "planned places to take some profit."],
    ["Long", "earns when the price rises."],
    ["Short", "earns when the price falls."],
  ],
  hinglish: [
    ["Entry", "jahan trade shuru hota hai."],
    ["Stop", "jahan maan lete hain ki galat the, aur bahar."],
    ["TP1, TP2, TP3", "pehle se tay jagah, jahan thoda profit lete hain."],
    ["Long", "price upar gaya to kamai."],
    ["Short", "price neeche gaya to kamai."],
  ],
};

/** The words a newcomer needs, beside the picture that uses them. */
export function Terms({ locale }: { locale: Locale }) {
  return (
    <dl className="terms">
      {words[locale].map(([word, meaning]) => (
        <div key={word}>
          <dt>{word}</dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}
