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
  const jump = { liquidation: c.items.liquidation.name, "position-size": c.items.positionSize.name, "profit-loss": c.items.profitLoss.name, tax: c.items.tax.name };
  return (
    <div className="tools-page">
      <Calculators items={c.items} locale={locale} falls={falls}>
        <h1 className="big">{c.hero}</h1>
        <p className="lead mt-4 max-w-[40ch]">{c.note}</p>
        <ul className="brink-jump">
          {Object.entries(jump).map(([id, name]) => (
            <li key={id}>
              <a href={`#${id}`} className="chip inline-flex items-center">
                {name}
              </a>
            </li>
          ))}
        </ul>
      </Calculators>
    </div>
  );
}
