import "server-only";
import type { BoardRow } from "@/components/academy/study-table";
import type { Locale } from "@/lib/contracts";
import { patternCards } from "./pattern-cards";

/** The numbers of the 45 tested patterns, without any drawing. */
export const studyRows = (locale: Locale): BoardRow[] => patternCards(locale).map(({ slug, name, href, direction, kind, cases, worked, failed, chance, average, few }) => ({ slug, name, href, direction, kind, cases, worked, failed, chance, average, few }));
