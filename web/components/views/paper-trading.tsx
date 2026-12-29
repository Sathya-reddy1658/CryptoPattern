import { Suspense } from "react";
import { PaperScreen } from "@/components/paper/screen";
import { paperWords } from "@/components/paper/words";
import type { Locale } from "@/lib/contracts";
import { SYMBOL_LIST } from "@/server/market/symbols";
import "@/components/paper/paper.css";

/** The address decides the coin and the signal, so the screen itself waits for the browser. */
export function PaperTradingView({ locale }: { locale: Locale }) {
  const w = paperWords[locale];
  return (
    <Suspense
      fallback={
        <div className="shell min-h-svh pt-28">
          <h1>{w.title}</h1>
          <p className="lead mt-4">{w.loading}</p>
        </div>
      }
    >
      <PaperScreen locale={locale} coins={SYMBOL_LIST} />
    </Suspense>
  );
}
