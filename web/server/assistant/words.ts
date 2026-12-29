import en from "@/content/en/copy/assistant.json";
import hinglish from "@/content/hinglish/copy/assistant.json";
import type { AssistantAnswer, AssistantTopic, Locale } from "@/lib/contracts";

/** The prepared texts, written by a person. The model never writes any of these. */
export const words = { en, hinglish } satisfies Record<Locale, typeof en>;

interface Prepared {
  text: string;
  link?: { label: string; href: string };
  call?: { label: string; href: string };
  emergency?: { label: string; href: string };
}

export function prepared(topic: AssistantTopic, language: Locale): Pick<AssistantAnswer, "topic" | "text" | "sources" | "calls"> {
  const w = words[language];
  const all: Record<AssistantTopic, Prepared> = { ...w.refusals, ...w.distress, journalConsent: { text: w.journalConsent.text } };
  const { text, link, call, emergency } = all[topic];
  return {
    topic,
    text,
    sources: link ? [{ title: link.label, path: link.href }] : [],
    calls: [call, emergency].filter((c) => c !== undefined),
  };
}

/** What to say above the matching pages when the model did not answer. */
export function searchText(reason: NonNullable<AssistantAnswer["reason"]>, language: Locale, plan: "guest" | "free" | "pro", limit: number, found: boolean): string {
  const w = words[language];
  if (reason === "limit") return w.limits[plan].replace("{limit}", String(limit));
  if (reason === "slow" || reason === "failed") return w.errors[reason];
  return found ? w.resting.text : w.resting.none;
}
