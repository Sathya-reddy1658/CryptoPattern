import { Title } from "@/components/ui/lit";
import { Drawing } from "@/components/academy/drawing";
import { more } from "@/components/academy/library-words";
import { WordPlay } from "@/components/academy/word-list";
import { JsonLd } from "@/components/content/trust-box";
import type { Locale } from "@/lib/contracts";
import { hubBreadcrumbData } from "@/lib/seo";
import { academyCopy } from "@/lib/ui/copy";
import { glyphFor } from "@/lib/ui/openings";
import { wordGroups } from "@/lib/ui/word-groups";
import "@/components/academy/base.css";
import "@/components/academy/shelf.css";

export function GlossaryView({ locale }: { locale: Locale }) {
  const g = academyCopy[locale].glossary;
  const m = more[locale];
  const groups = wordGroups(locale);
  const art = Object.fromEntries(groups.flatMap((x) => x.words).map((w) => [w.slug, <Drawing key={w.slug} id={`g-${w.slug}`} g={glyphFor(w.href, locale)} />]));
  return (
    <div data-room="academy" className="academy">
      <JsonLd data={hubBreadcrumbData(locale, "glossary")} />
      <WordPlay groups={groups} art={art} words={{ search: g.search, none: m.noWord, another: m.another, open: m.open }}>
        <h1>
          <Title>{g.hero}</Title>
        </h1>
        <p className="lead mt-4 max-w-[40ch]">{g.sub}</p>
      </WordPlay>
    </div>
  );
}
