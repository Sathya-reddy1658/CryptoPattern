import { Journal } from "@/components/journal/journal";
import type { Locale } from "@/lib/contracts";
import { proCopy } from "@/lib/ui/copy";

export function JournalView({ locale }: { locale: Locale }) {
  const j = proCopy[locale].journal;
  return (
    <div data-room="academy" className="room-light">
      <div className="shell pb-28 pt-28 md:pt-36">
        <Journal locale={locale} title={j.title} sub={j.sub} />
      </div>
    </div>
  );
}
