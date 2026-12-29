import { isSet } from "@/config/brand";
import { owner } from "@/config/owner";
import en from "@/content/en/copy/contact.json";
import hinglish from "@/content/hinglish/copy/contact.json";
import type { Locale } from "@/lib/contracts";

const DETAILS = ["legalName", "address", "contactEmail", "complaintsName", "complaintsEmail", "complaintsPhone"] as const;

/** True once the owner has filled in every contact detail in config/owner.ts. Until then the page must answer "not found", and nothing links to it. */
export const contactReady = (): boolean => DETAILS.every((k) => isSet(owner[k]));

export interface ContactPage {
  title: string;
  description: string;
  intro: string;
  sections: { id: string; title: string; text?: string; list?: string[] }[];
  report: { text: string; href: string };
}

/** The contact and complaints page with the owner's details in place, or null while any of them is missing. */
export function contactPage(locale: Locale): ContactPage | null {
  if (!contactReady()) return null;
  const { sections, report, reportHref, ...rest } = locale === "en" ? en : hinglish;
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (_, key) => String(owner[key as (typeof DETAILS)[number]]));
  return { ...rest, sections: sections.map((s) => ({ ...s, ...(s.text && { text: fill(s.text) }) })), report: { text: report, href: reportHref } };
}
