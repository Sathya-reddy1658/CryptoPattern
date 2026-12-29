import "server-only";
import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
import crypto from "./what-is-crypto-trading";

const all: Record<string, (t: (en: string, hi: string) => string) => Board> = { "what-is-crypto-trading": crypto };

/** The infographics of a lesson, or null while it has none. */
export const getBoard = (slug: string, locale: Locale): Board | null => all[slug]?.((en, hi) => (locale === "en" ? en : hi)) ?? null;
