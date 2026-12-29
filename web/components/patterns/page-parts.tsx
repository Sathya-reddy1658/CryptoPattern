import Link from "next/link";
import { more } from "@/components/academy/library-words";
import type { Locale } from "@/lib/contracts";
import { getPage, relatedLinks } from "@/lib/seo";
import type { PageType } from "@/lib/seo/site";
import { homeCopy } from "@/lib/ui/home-copy";

export function Crumb({ to, children }: { to: string; children: string }) {
  return (
    <Link href={to} className="eyebrow inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
      {children}
    </Link>
  );
}

export function Next({ locale, type, slug }: { locale: Locale; type: PageType; slug: string }) {
  const page = getPage(locale, type, slug);
  const links = page ? relatedLinks(page) : [];
  return (
    <>
      {links.length > 0 && (
        <nav aria-label={more[locale].related} className="mt-20 border-t-2 border-room pt-5">
          <p className="text-lg font-semibold">{more[locale].related}</p>
          <ul className="grid gap-x-12 md:grid-cols-2">
            {links.map((l) => (
              <li key={l.href} className="border-b border-rule">
                <Link href={l.href} className="flex min-h-14 items-center py-2 font-semibold hover:text-room-2">
                  {l.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <p className="mt-8 text-muted">{homeCopy[locale].common.educationLine}</p>
    </>
  );
}
