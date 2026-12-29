import Link from "next/link";
import { JsonLd } from "@/components/content/trust-box";
import { Sky } from "@/components/patterns/sky";
import "@/components/patterns/gallery.css";
import type { Locale } from "@/lib/contracts";
import { hubBreadcrumbData } from "@/lib/seo";
import { academyCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { patternCopy } from "@/lib/ui/pattern-copy";
import { patternStars } from "@/lib/ui/pattern-space";
import { more } from "./library";

export function PatternsView({ locale }: { locale: Locale }) {
  const p = academyCopy[locale].patterns;
  const w = patternCopy[locale];
  const m = more[locale];
  const stars = patternStars(locale);
  const clear = stars.filter((s) => s.verdict === "better-than-chance").length;
  const above = stars.filter((s) => s.worked > s.chance).length;
  return (
    <div data-room="patterns">
      <JsonLd data={hubBreadcrumbData(locale, "patterns")} />
      <Sky
        stars={stars}
        words={{ ...m, ...w, search: p.search, few: p.page.tooFew, casesLabel: p.page.cases, workedLabel: p.page.worked, failedLabel: p.page.failed, average: p.page.average }}
        head={
          <>
            <h1>{p.hero}</h1>
            <p className="lead mt-5 max-w-[36ch]">{w.lineHelp}</p>
          </>
        }
      />
      <div className="shell pb-24 pt-10">
        <section className="tally">
          <p className="display tally-big">{fill(w.noneBig, { n: clear, all: stars.length })}</p>
          <div>
            <p className="lead max-w-[42ch]">{fill(w.noneText, { above, below: stars.length - above })}</p>
            <Link href={href(locale, "/academy/guides/we-tested-45-patterns")} className="link mt-4 inline-flex min-h-11 items-center text-lg">
              {m.survived}
            </Link>
            <p className="mt-3 text-muted">
              {p.page.period} {w.faint} {w.rangeHelp}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
