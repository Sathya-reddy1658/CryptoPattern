import { Calculators } from "@/components/tools/calculators";
import type { Locale } from "@/lib/contracts";
import { toolsCopy } from "@/lib/ui/copy";
import facts from "@/study/lesson-facts.json";

/** On how many days Bitcoin fell at least this far below its opening price. From our own study. */
const falls = Object.entries(facts.BTCUSDT.dayFellFromOpenBy).map(([name, v]) => ({ move: parseFloat(name) / 100, share: v.share }));

export function ToolsView({ locale }: { locale: Locale }) {
  const c = toolsCopy[locale];
  const jump = { "position-size": c.items.positionSize.name, "profit-loss": c.items.profitLoss.name, liquidation: c.items.liquidation.name, tax: c.items.tax.name };
  return (
    <div data-room="signals" className="room-light">
      <div className="shell pb-20 pt-28 md:pt-36">
        <h1 className="max-w-[14ch]">{c.hero}</h1>
        <p className="lead mt-6 max-w-[48ch]">{c.note}</p>
        <ul className="mb-14 mt-8 flex flex-wrap gap-2">
          {Object.entries(jump).map(([id, name]) => (
            <li key={id}>
              <a href={`#${id}`} className="chip inline-flex">
                {name}
              </a>
            </li>
          ))}
        </ul>
        <Calculators items={c.items} locale={locale} falls={falls} />
      </div>
    </div>
  );
}
