import type { BoardWords } from "@/components/signals/board";
import type { Locale } from "@/lib/contracts";
import { academyCopy, signalsCopy } from "./copy";
import { homeCopy } from "./home-copy";
import { signalWords } from "./signals";

/** Every word the signal parts need, gathered once on the server. */
export function boardCopy(locale: Locale): BoardWords {
  const home = homeCopy[locale].scene5Signals;
  const { list, detail } = signalsCopy[locale];
  return {
    words: signalWords[locale],
    names: { entry: home.card.entry, stop: home.card.stop },
    status: home.status,
    events: detail.events,
    locked: home.locked,
    example: homeCopy[locale].common.exampleLabel,
    education: homeCopy[locale].common.educationLine,
    why: detail.reason,
    replay: academyCopy[locale].lesson.replay,
    checked: list.checked,
    tabs: list.tabs,
    directions: { long: home.filters.long, short: home.filters.short },
    loadMore: list.loadMore,
    noMatch: list.noMatch,
    quiet: { title: signalWords[locale].off, text: signalWords[locale].offText },
  };
}
