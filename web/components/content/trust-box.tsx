import Link from "next/link";
import type { Locale } from "@/lib/contracts";
import { getPage, trustFor, toJsonLd } from "@/lib/seo";
import type { PageType } from "@/lib/seo/site";
import { shortDate } from "@/lib/ui/i18n";

/** Data for search engines. It is never shown. */
export const JsonLd = ({ data }: { data: Parameters<typeof toJsonLd>[0] }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(data) }} />;

const link = "font-semibold underline decoration-1 underline-offset-4 hover:text-room-2";

/** Who wrote the page, when it was checked and what it relies on. Anything we do not know is left out. */
export function TrustBox({ type, locale, slug, className = "" }: { type: PageType; locale: Locale; slug: string; className?: string }) {
  const page = getPage(locale, type, slug);
  if (!page) return null;
  const t = trustFor(page);
  return (
    <footer className={`border-t border-rule pt-5 text-base text-muted ${className}`}>
      <p className="flex flex-wrap items-center gap-x-7 gap-y-1">
        {t.author && (
          <span>
            {t.author.label}{" "}
            <Link href={t.author.href} className={link}>
              {t.author.name}
            </Link>
          </span>
        )}
        <span className="num">
          {t.checked.label} <time dateTime={t.checked.date}>{shortDate(t.checked.date)}</time>
        </span>
        <Link href={t.method.href} className={`${link} inline-flex min-h-11 items-center`}>
          {t.method.label}
        </Link>
        {t.mistake && (
          <a href={t.mistake.href} className={`${link} inline-flex min-h-11 items-center`}>
            {t.mistake.label}
          </a>
        )}
      </p>
      {t.sources.items.length > 0 && (
        <div className="mt-2">
          <p>{t.sources.label}</p>
          <ul>
            {t.sources.items.map((s) => (
              <li key={s.href}>
                {s.href.startsWith("/") ? (
                  <Link href={s.href} className={`${link} inline-flex min-h-11 items-center`}>
                    {s.name}
                  </Link>
                ) : (
                  <a href={s.href} rel="noopener" className={`${link} inline-flex min-h-11 items-center`}>
                    {s.name}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </footer>
  );
}
