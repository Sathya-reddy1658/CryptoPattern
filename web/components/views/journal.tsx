import { Journal } from "@/components/journal/journal";
import type { Locale } from "@/lib/contracts";
import { proCopy } from "@/lib/ui/copy";

export function JournalView({ locale }: { locale: Locale }) {
  const j = proCopy[locale].journal;
  return (
    <div data-room="academy" className="room-light">
      <div className="shell pb-28 pt-28 md:pt-36">
        <h1 className="lesson-title">{j.title}</h1>
        <p className="lead mt-6 max-w-[50ch]">{j.sub}</p>
        <div className="mt-12">
          <Journal locale={locale} />
        </div>
      </div>
    </div>
  );
}
