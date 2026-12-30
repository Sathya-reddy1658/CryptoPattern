import { Title } from "@/components/ui/lit";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Hub } from "@/components/academy/hub";
import { extra, hubWords, lensWords } from "@/components/academy/words";
import { JsonLd } from "@/components/content/trust-box";
import { Shape } from "@/components/patterns/library";
import type { Locale } from "@/lib/contracts";
import { hubBreadcrumbData } from "@/lib/seo";
import { listDocs } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { courseCards } from "@/lib/ui/course";
import { href } from "@/lib/ui/i18n";
import { plainLine } from "@/lib/ui/plain-lines";
import { patternCards } from "@/lib/ui/pattern-cards";
import { wordName } from "@/lib/ui/sections";
import { skyVars } from "@/lib/ui/sky";
import "@/components/academy/base.css";
import "@/components/academy/hub.css";

export function AcademyView({ locale }: { locale: Locale }) {
  const c = academyCopy[locale].hub;
  const x = extra[locale];
  const cards = courseCards(locale).map((l) => ({ ...l, lessons: l.lessons.map((x) => ({ ...x, promise: plainLine(x.slug, locale) ?? x.promise })) }));
  return (
    <div data-room="academy" className="academy">
      <JsonLd data={hubBreadcrumbData(locale, "lessons")} />
      <Hub levels={cards} words={hubWords(locale)} lens={lensWords(locale)} note={{ text: c.proNote, href: href(locale, c.proButton.href), label: c.proButton.label }}>
        <h1>
          <Title>{c.hero}</Title>
        </h1>
        <p className="lead max-w-[34ch]">{x.hubLead}</p>
      </Hub>
      <SideDoors locale={locale} />
      <p className="shell py-8">
        <Link href={href(locale, "/sign-in")} className="link inline-flex min-h-11 items-center">
          {c.signInNote}
        </Link>
      </p>
    </div>
  );
}

/** Three ways out of the course, each showing a real piece of what is behind it. */
function SideDoors({ locale }: { locale: Locale }) {
  const c = academyCopy[locale].hub.side;
  const shapes = patternCards(locale).filter((p) => ["head-and-shoulders", "bull-flag", "double-bottom"].includes(p.slug));
  const words = listDocs("glossary", locale).map((d) => wordName(d.meta.title));
  const checks = listDocs("safety", locale).map((d) => d.meta.title);
  return (
    <section className="ways">
      <Link href={href(locale, c.patterns.href)} data-room="patterns" className="way way-patterns">
        <span aria-hidden className="way-shapes">
          {shapes.map((p, i) => (
            <span key={p.slug} style={{ "--i": i } as CSSProperties}>
              <Shape p={p} />
            </span>
          ))}
        </span>
        <span className="way-name display">{c.patterns.title}</span>
      </Link>
      <Link href={href(locale, c.glossary.href)} className="way way-words" style={skyVars(2)}>
        <span aria-hidden className="way-stream">
          {[0, 1, 2].map((r) => (
            <span key={r} style={{ "--i": r } as CSSProperties}>
              {[0, 1].map((copy) => (
                <span key={copy}>{words.filter((_, i) => i % 3 === r).slice(0, 9).join("  ·  ")}  ·  </span>
              ))}
            </span>
          ))}
        </span>
        <span className="way-name display">{c.glossary.title}</span>
      </Link>
      <Link href={href(locale, c.guides.href)} className="way way-guides" style={skyVars(4)}>
        <span aria-hidden className="way-notes">
          {checks.map((t, i) => (
            <span key={t} style={{ "--i": i } as CSSProperties}>
              {t}
            </span>
          ))}
        </span>
        <span className="way-name display">{c.guides.title}</span>
      </Link>
    </section>
  );
}
