import { Weekly } from "@/components/journal/weekly";
import type { Locale } from "@/lib/contracts";
import { proCopy } from "@/lib/ui/copy";

export function WeeklyView({ locale }: { locale: Locale }) {
  const { section } = proCopy[locale].whenReady.find((f) => f.feature === "weeklyReview")!;
  const words = section as { title: string; sub: string; note: string; tooFew: string };
  return (
    <div data-room="academy" className="room-light">
      <div className="shell pb-28 pt-28 md:pt-36">
        <Weekly locale={locale} title={words.title} sub={words.sub} tooFew={words.tooFew} />
        <p className="mt-6 text-muted">{words.note}</p>
      </div>
    </div>
  );
}
