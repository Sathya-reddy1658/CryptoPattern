import Link from "next/link";
import type { Locale } from "@/lib/contracts";
import { href } from "@/lib/ui/i18n";
import type { PatternDoc } from "@/lib/ui/content";
import { getStudy } from "@/lib/ui/study";
import { failureLabel } from "./failure-rate";
import { PatternIcon } from "./pattern-icon";

/** Floor tiles, one pattern on each, edges touching like a real tiled floor. */
export function PatternGrid({ docs, locale }: { docs: PatternDoc[]; locale: Locale }) {
  return (
    <ul className="grid grid-cols-2 pl-px pt-px md:grid-cols-3 lg:grid-cols-4">
      {docs.map((d) => (
        <li key={d.meta.slug} className="-ml-px -mt-px border border-rule">
          <Link href={href(locale, `/patterns/${d.meta.slug}`)} className="flex h-full flex-col p-3 focus-visible:relative hover:bg-raise md:p-5">
            <PatternIcon slug={d.meta.slug} className="w-full" />
            <span className="mt-3 text-lg font-bold leading-tight md:text-xl">{d.meta.title}</span>
            <span className="num mt-1 text-base text-muted">{failureLabel(getStudy(d.meta.studyId), locale)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
