import { Journal } from "@/components/journal/journal";
import type { Locale } from "@/lib/contracts";

export function JournalView({ locale }: { locale: Locale }) {
  return (
    <div data-room="academy" className="room-light">
      <div className="shell pb-28 pt-28 md:pt-36">
        <Journal locale={locale} />
      </div>
    </div>
  );
}
