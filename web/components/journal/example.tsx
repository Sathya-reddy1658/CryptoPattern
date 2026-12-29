import type { Locale } from "@/lib/contracts";
import { percent } from "@/lib/ui/i18n";

const rows = [
  { en: "Bull flag", hinglish: "Bull flag", trades: 9, result: 0.021 },
  { en: "Retest", hinglish: "Retest", trades: 7, result: 0.008 },
  { en: "Late entry", hinglish: "Late entry", trades: 6, result: -0.019 },
  { en: "Revenge trade", hinglish: "Badla trade", trades: 4, result: -0.034 },
];

/** Made-up trades, always labelled. Shows what the statistics look like without showing anyone's own. */
export function ExampleStats({ locale }: { locale: Locale }) {
  return (
    <figure>
      <figcaption>
        <span className="tag tag-example">Example</span> <span className="text-muted">{locale === "en" ? "Made-up trades" : "Banaye hue trades"}</span>
      </figcaption>
      <ul className="num mt-4 grid gap-3">
        {rows.map((r) => (
          <li key={r.en} className="grid grid-cols-[1fr_auto] gap-x-4 sm:grid-cols-[11rem_1fr_5rem] sm:items-center">
            <span>
              {r[locale]} <span className="text-muted">{r.trades} trades</span>
            </span>
            <span className="grid h-4 grid-cols-2 max-sm:order-3 max-sm:col-span-2 max-sm:mt-1">
              <span className="flex justify-end border-r border-white/50">{r.result < 0 && <span className="bg-down" style={{ width: `${(-r.result / 0.034) * 100}%` }} />}</span>
              <span>{r.result > 0 && <span className="block h-full bg-up" style={{ width: `${(r.result / 0.034) * 100}%` }} />}</span>
            </span>
            <strong className={`text-right ${r.result > 0 ? "text-up" : "text-[var(--down-text)]"}`}>
              {r.result > 0 ? "+" : "−"}
              {percent(Math.abs(r.result), 1)}
            </strong>
          </li>
        ))}
      </ul>
    </figure>
  );
}
