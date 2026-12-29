import type { Locale } from "@/lib/contracts";
import { percent, shortDate } from "@/lib/ui/i18n";
import type { TestedStudy } from "@/lib/ui/study";

const copy = {
  en: {
    failed: "of the time it failed in our test",
    none: "Not tested yet",
    noneBody: "We will show the failure rate here once our own test is finished. Until then we would rather show nothing than guess.",
    rows: { sample: "Times found", worked: "Worked", move: "Average move after", period: "Period", frame: "Candle size", fees: "Fees counted" },
    past: "Past results on past charts. They do not tell you what the next one will do.",
  },
  hinglish: {
    failed: "baar yeh hamare test mein fail hua",
    none: "Abhi test nahi hua",
    noneBody: "Hamara apna test poora hote hi failure rate yahan dikhega. Tab tak andaaza lagane se accha hai kuch na dikhana.",
    rows: { sample: "Kitni baar mila", worked: "Chala", move: "Baad ka average move", period: "Samay", frame: "Candle size", fees: "Fees jodi" },
    past: "Yeh purane charts ke purane results hain. Agli baar kya hoga, yeh nahi batate.",
  },
};

export function FailureRate({ study, locale }: { study: TestedStudy | null; locale: Locale }) {
  const t = copy[locale];
  if (!study) {
    return (
      <div className="rounded-md border-2 border-dashed border-rule p-5">
        <h2 className="text-2xl">{t.none}</h2>
        <p className="mt-2">{t.noneBody}</p>
      </div>
    );
  }
  const rows = [
    [t.rows.sample, study.sampleSize.toLocaleString("en-IN")],
    [t.rows.worked, percent(study.successRate)],
    [t.rows.move, `${study.averageMove > 0 ? "+" : ""}${percent(study.averageMove, 1)}`],
    [t.rows.period, `${shortDate(study.period.from)} – ${shortDate(study.period.to)}`],
    [t.rows.frame, study.timeframe],
    [t.rows.fees, percent(study.feesAssumed, 2)],
  ];
  return (
    <div>
      <h2 className="flex flex-wrap items-end gap-x-4">
        <span className="num text-8xl font-extrabold leading-[0.85] text-down">{percent(study.failureRate)}</span>
        <span className="max-w-[14ch] text-xl leading-tight">{t.failed}</span>
      </h2>
      <dl className="num mt-6 grid gap-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 border-b border-rule pb-2">
            <dt>{k}</dt>
            <dd className="text-right font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-base text-muted">{t.past}</p>
    </div>
  );
}

export function failureLabel(study: TestedStudy | null, locale: Locale): string {
  if (!study) return copy[locale].none;
  return locale === "en" ? `Failed ${percent(study.failureRate)}` : `${percent(study.failureRate)} fail`;
}
