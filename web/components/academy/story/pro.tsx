import "server-only";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/contracts";
import { proWords } from "@/lib/ui/stories/pro";
import look from "./looks/pro";
import { Look } from "./parts";
import { Apart, Half, Rent, Sorted, ThreeAnswers, Twins, Wall, Wild } from "./pro-hands";
import "../kit/kit.css";

type Words = ReturnType<typeof proWords>;
const openings: Record<string, (w: Words, name: string) => ReactNode> = {
  "perpetuals-and-funding": (w, name) => <Rent w={w.rent} name={name} />,
  "open-interest": (w, name) => <Twins w={w.twins} name={name} />,
  "reading-the-order-book": (w, name) => <Wall w={w.wall} name={name} />,
  "trading-volatile-days": (w, name) => <Wild w={w.wild} name={name} />,
  "three-timeframe-walkthrough": (w, name) => <ThreeAnswers w={w.three} name={name} />,
  "scaling-out": (w, name) => <Half w={w.half} name={name} />,
  "trade-breakdowns": (w, name) => <Apart w={w.apart} name={name} />,
  "build-your-playbook": (w, name) => <Sorted w={w.book} name={name} />,
};

/** The first moment of a PRO lesson, then its title and the public opening words. */
export const ProOpening = ({ slug, locale, name, title, lead }: { slug: string; locale: Locale; name: string; title: ReactNode; lead: string }) => (
  <>
    <Look name="pro" css={look} />
    {openings[slug](proWords(locale), name)}
    <section className="scene receipt" id="what">
      <div className="shell">
        {title}
        <p className="receipt-slip pro-lead">{lead}</p>
      </div>
    </section>
  </>
);
