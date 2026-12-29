import "@/components/scenes/poster.css";
import "@/components/tools/tools.css";
import { Calculators } from "@/components/tools/calculators";
import type { Locale } from "@/lib/contracts";
import { toolsCopy } from "@/lib/ui/copy";
import facts from "@/study/lesson-facts.json";

/** On how many days Bitcoin fell at least this far below its opening price. From our own study. */
const falls = Object.entries(facts.BTCUSDT.dayFellFromOpenBy).map(([name, v]) => ({ move: parseFloat(name) / 100, share: v.share }));

export function ToolsView({ locale }: { locale: Locale }) {
  const c = toolsCopy[locale];
  return (
    <div className="tools-page">
      <Calculators items={c.items} locale={locale} falls={falls}>
        <p className="ask-note">{c.note}</p>
      </Calculators>
    </div>
  );
}
