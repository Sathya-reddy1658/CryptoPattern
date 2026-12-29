import Link from "next/link";
import { LiveChart } from "@/components/chart/live-chart";
import type { Locale } from "@/lib/contracts";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { walkThrough } from "@/lib/ui/walk";

const words = {
  en: {
    title: "Practise with pretend rupees",
    text: "Paper trading is being built now. You will open and close trades on this page without using real money.",
    meanwhile: "Until it opens, learn to size a trade. You will need it on day one.",
    tool: "Work out a trade size",
    lesson: "Read the lesson",
    replay: "Play it again",
    alt: "Example chart: price dips, holds above the stop and climbs to the target.",
    entry: "Entry",
    stop: "Stop",
    target: "Target",
  },
  hinglish: {
    title: "Nakli rupaye se practice karo",
    text: "Paper trading abhi ban raha hai. Isi page par aap bina asli paise ke trade khol aur band kar paoge.",
    meanwhile: "Tab tak trade ka size nikaalna seekh lo. Pehle hi din kaam aayega.",
    tool: "Trade ka size nikaalo",
    lesson: "Lesson padho",
    replay: "Phir se chalao",
    alt: "Example chart: price girta hai, stop ke upar rukta hai aur target tak chadhta hai.",
    entry: "Entry",
    stop: "Stop",
    target: "Target",
  },
} as const;

/** Holds the address until the paper trading branch replaces it. */
export function PaperTradingView({ locale }: { locale: Locale }) {
  const w = words[locale];
  return (
    <div data-room="signals" className="room-light">
      <div className="shell grid min-h-[86svh] items-center gap-12 pb-20 pt-28 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h1>{w.title}</h1>
          <p className="lead mt-6 max-w-[44ch]">{w.text}</p>
          <p className="mt-4 max-w-[44ch] text-muted">{w.meanwhile}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href={href(locale, "/academy")} className="btn btn-solid">
              {w.tool}
            </Link>
            <Link href={href(locale, "/pro")} className="btn btn-line">
              {w.lesson}
            </Link>
          </div>
        </div>
        <LiveChart
          candles={walkThrough([100, 104, 101, 103, 99, 107, 105, 112], 4, 11)}
          levels={[
            { price: 112, label: w.target, tone: "up", from: 15 },
            { price: 101, label: w.entry, tone: "gold", from: 15 },
            { price: 97, label: w.stop, tone: "down", from: 15 },
          ]}
          alt={w.alt}
          replay={w.replay}
          tag={homeCopy[locale].common.exampleLabel}
        />
      </div>
    </div>
  );
}
