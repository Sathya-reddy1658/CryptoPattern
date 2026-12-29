import Link from "next/link";
import { JsonLd } from "@/components/content/trust-box";
import { BigTitle } from "@/components/home/lower/big-title";
import { Sky } from "@/components/patterns/sky";
import "@/styles/big.css";
import "@/components/patterns/gallery.css";
import type { Locale } from "@/lib/contracts";
import { hubBreadcrumbData } from "@/lib/seo";
import { academyCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { patternCopy } from "@/lib/ui/pattern-copy";
import { patternStars } from "@/lib/ui/pattern-space";
import { more } from "@/components/academy/library-words";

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
        words={{ ...w, search: p.search, none: m.none, direction: m.direction, kind: m.kind, casesLabel: p.page.cases, workedLabel: p.page.worked, failedLabel: p.page.failed, average: p.page.average }}
        head={
          <>
            <BigTitle as="h1" id="patterns-title" text={w.title} className="one-title" />
            <p className="lead mt-3 max-w-[40ch] md:mt-5">{w.titleText}</p>
          </>
        }
        wallHead={
          <>
            <BigTitle id="wall-title" text={w.wallTitle} className="sphere-title" />
            <p className="lead mx-auto mt-4 max-w-[58ch]">{w.wallText}</p>
          </>
        }
        skyHead={
          <>
            <BigTitle id="line-title" text={w.lineTitle} className="sky-title" />
            <p className="lead mt-4 max-w-[36ch]">{w.lineHelp}</p>
          </>
        }
      />
      <div className="shell pb-24 pt-10">
        <section className="tally">
          <p className="display big tally-big">{fill(w.noneBig, { n: clear, all: stars.length })}</p>
          <div>
            <p className="lead max-w-[42ch]">{fill(w.noneText, { above, below: stars.length - above })}</p>
            <Link href={href(locale, "/academy/guides/we-tested-45-patterns")} className="link mt-4 inline-flex min-h-11 items-center text-lg">
              {m.survived}
            </Link>
            <p className="mt-3 text-muted">
              {p.page.period} {w.faint}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
