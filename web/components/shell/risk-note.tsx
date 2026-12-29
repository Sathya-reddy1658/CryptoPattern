import type { Locale } from "@/lib/contracts";
import { RISK } from "@/lib/ui/legal";

/** The ASCI risk text: plain background, readable size, never animated. */
export function RiskNote({ locale, label = "Risk" }: { locale: Locale; label?: string }) {
  return (
    <aside aria-label={label} className="page border-y-2 border-rule">
      <div className="shell py-5 text-lg font-semibold leading-snug">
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
