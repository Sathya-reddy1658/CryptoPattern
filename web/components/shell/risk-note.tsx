import type { Locale } from "@/lib/contracts";
import { RISK } from "@/lib/ui/legal";

/** The ASCI risk text: plain background, readable size, never animated. */
export function RiskNote({ locale }: { locale: Locale }) {
  return (
    <aside data-keep-clear aria-label="Risk" className="relative z-10 border-y border-rule bg-[#11131b]">
      <div className="shell py-6 text-lg font-semibold leading-snug">
        <p>{RISK[locale]}</p>
        {locale === "hinglish" && (
          <p lang="en-IN" className="mt-2 text-base font-normal">
            {RISK.en}
          </p>
        )}
      </div>
    </aside>
  );
}
