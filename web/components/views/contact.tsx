import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Locale } from "@/lib/contracts";
import { contactPage } from "@/lib/seo";
import { href } from "@/lib/ui/i18n";

/** Not found until every detail in config/owner.ts is filled in. */
export function ContactView({ locale }: { locale: Locale }) {
  const page = contactPage(locale);
  if (!page) notFound();
  return (
    <article className="room-light">
      <div className="shell pb-24 pt-28 md:pt-36">
        <h1 className="lesson-title !max-w-[18ch]"><Title>{page.title}</Title></h1>
        <p className="lead mt-6 max-w-[48ch]">{page.intro}</p>
        <div className="mt-12">
          {page.sections.map((s) => (
            <section key={s.id} className="grid gap-x-16 gap-y-3 border-t border-rule py-8 lg:grid-cols-[1fr_1.9fr]">
              <h2 id={s.id} className="part-title">
                {s.title}
              </h2>
              <div className="max-w-[62ch]">
                {s.text && <p className="break-words">{s.text}</p>}
                {s.list && (
                  <ol className="grid list-decimal gap-2 pl-5">
                    {s.list.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ol>
                )}
              </div>
            </section>
          ))}
        </div>
        <Link href={href(locale, page.report.href)} className="btn btn-solid mt-8">
          {page.report.text}
        </Link>
      </div>
    </article>
  );
}
