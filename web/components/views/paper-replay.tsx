import type { Metadata } from "next";
import { ReplayScreen } from "@/components/paper/replay";
import { replayWords } from "@/components/paper/replay-words";
import type { Locale } from "@/lib/contracts";
import { SYMBOLS } from "@/server/market/symbols";
import "@/components/paper/paper.css";

/** Only useful to members, so search engines are sent to the pages that explain it. */
export const replayMeta = (locale: Locale): Metadata => ({
  title: replayWords[locale].title,
  description: replayWords[locale].sub,
  robots: { index: false, follow: true },
});

export const ReplayView = ({ locale }: { locale: Locale }) => <ReplayScreen locale={locale} coins={SYMBOLS} />;
