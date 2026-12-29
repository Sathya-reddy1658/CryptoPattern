import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/contracts";
import { href } from "@/lib/ui/i18n";

/** A PRO feature for someone without PRO: what it does, a made-up preview, and where to read more. Never the real thing hidden by CSS. */
export function ProLock({ locale, title, text, children }: { locale: Locale; title: string; text: string; children?: ReactNode }) {
  return (
    <section className="gold-edge p-6 md:p-8">
      <h2 className="part-title flex flex-wrap items-center gap-3">
        {title} <span className="tag tag-example">PRO</span>
      </h2>
      <p className="mt-3 max-w-[56ch]">{text}</p>
      {children && (
        <div className="mt-5">{children}</div>
      )}
      <Link href={href(locale, "/pro")} className="link mt-4 inline-flex min-h-11 items-center">
        {locale === "en" ? "See what PRO includes" : "Dekho PRO mein kya hai"}
      </Link>
    </section>
  );
}
