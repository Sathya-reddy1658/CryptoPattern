import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { Suspense } from "react";
import { PaperScreen } from "@/components/paper/screen";
import { paperWords } from "@/components/paper/words";
import type { Locale } from "@/lib/contracts";
import { href } from "@/lib/ui/i18n";
import { SYMBOL_LIST } from "@/server/market/symbols";
import "@/components/paper/paper.css";

/** The address decides the coin and the signal, so the screen itself waits for the browser. What it is stands below it. */
export function PaperTradingView({ locale }: { locale: Locale }) {
  const w = paperWords[locale];
  return (
    <>
      <Suspense
        fallback={
          <div className="shell min-h-svh pt-28">
            <h1><Title>{w.title}</Title></h1>
            <p className="lead mt-4">{w.virtualLong}</p>
            <p className="mt-4 text-muted">{w.loading}</p>
          </div>
        }
      >
        <PaperScreen locale={locale} coins={SYMBOL_LIST} />
      </Suspense>
      {/* Made on the server, so it is there before the scripts are, and without them. */}
      <section className="shell pb-24 pt-12">
        <h2><Title>{w.about.title}</Title></h2>
        <p className="mt-4 max-w-[62ch]">{w.about.text}</p>
        <p className="mt-4 flex flex-wrap gap-x-6">
          <Link href={href(locale, "/academy/thirty-day-practice")} className="link inline-flex min-h-11 items-center">
            {w.about.plan}
          </Link>
          <Link href={href(locale, "/how-to-use")} className="link inline-flex min-h-11 items-center">
            {w.about.use}
          </Link>
        </p>
      </section>
    </>
  );
}
