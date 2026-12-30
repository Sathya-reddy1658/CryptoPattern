import { Title } from "@/components/ui/lit";
import type { Locale } from "@/lib/contracts";
import type { Text } from "@/lib/ui/i18n";

/**
 * Terms, a labelled draft. Still missing, and listed in the handover: legal name, address and governing law,
 * confirmed by the owner's lawyer.
 */
export const terms: { title: Text; description: Text; blocks: Record<Locale, [heading: string, body: string][]> } = {
  title: { en: "Terms", hinglish: "Terms" },
  description: { en: "The rules for using this site, in plain words.", hinglish: "Site use karne ke rules, seedhi bhasha mein." },
  blocks: {
    en: [
      ["18+ only", "Use this site only if you are 18 or older."],
      ["Education, not advice", "Everyone sees the same content. Nothing here is a suggestion to buy, sell or hold anything, and nothing here is written for your personal situation."],
      ["We can be wrong", "Lessons, tests and calculators can contain mistakes. Check anything important yourself, and ask a professional about tax and law."],
      ["Your decisions are yours", "If you trade, you take that risk yourself."],
    ],
    hinglish: [
      ["Sirf 18+", "Umar 18 ya zyada ho tabhi yeh site use karo."],
      ["Padhai hai, salah nahi", "Sabko same content dikhta hai. Yahan kuch bhi kharidne, bechne ya rakhne ki salah nahi hai, aur kuch bhi aapki apni situation ke liye nahi likha gaya."],
      ["Hum galat ho sakte hain", "Lessons, tests aur calculators mein galti ho sakti hai. Zaroori baat khud check karo. Tax aur kanoon ke liye professional se poochho."],
      ["Faisla aapka", "Trade karoge toh risk aapka apna hai."],
    ],
  },
};

export function TermsView({ locale }: { locale: Locale }) {
  return (
    <article className="room-light">
      <div className="shell pb-24 pt-28 md:pt-36">
        <h1 className="lesson-title"><Title>{terms.title[locale]}</Title></h1>
        <p className="lead mt-5">{terms.description[locale]}</p>
        <p className="mt-5 max-w-[66ch] border-l-4 border-gold bg-gold/10 px-4 py-3 font-semibold">
          {locale === "en" ? "Draft: a lawyer has not reviewed this page yet." : "Draft: yeh page abhi lawyer ne review nahi kiya hai."}
        </p>
        <div className="mt-12">
          {terms.blocks[locale].map(([heading, body]) => (
            <section key={heading} className="grid gap-x-16 gap-y-3 border-t border-rule py-8 lg:grid-cols-[1fr_1.9fr]">
              <h2 className="part-title">{heading}</h2>
              <p className="max-w-[62ch]">{body}</p>
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
