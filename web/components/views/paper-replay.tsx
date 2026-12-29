import { ReplayScreen } from "@/components/paper/replay";
import type { Locale } from "@/lib/contracts";
import { SYMBOLS } from "@/server/market/symbols";
import "@/components/paper/paper.css";


export const ReplayView = ({ locale }: { locale: Locale }) => <ReplayScreen locale={locale} coins={SYMBOLS} />;
