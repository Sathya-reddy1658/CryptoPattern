import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { brand, isSet } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { href, langTag, type Text } from "@/lib/ui/i18n";
import { AccountLink } from "./account-link";
import { MotionSwitch } from "./motion-switch";
import { DesktopNav, LanguageSwitch, PageState, TabBar } from "./nav";
import { RiskNote } from "./risk-note";

const footerLinks: { path: string; label: Text }[] = [
  { path: "/about", label: { en: "About", hinglish: "Hamare baare mein" } },
  { path: "/method", label: { en: "How we test", hinglish: "Hum test kaise karte hain" } },
  { path: "/corrections", label: { en: "Corrections", hinglish: "Galtiyan aur sudhaar" } },
  { path: "/official-handles", label: { en: "Official handles", hinglish: "Asli handles" } },
  { path: "/risk", label: { en: "Risk", hinglish: "Risk" } },
  { path: "/privacy", label: { en: "Privacy", hinglish: "Privacy" } },
  { path: "/terms", label: { en: "Terms", hinglish: "Terms" } },
  { path: "/quiz", label: { en: "Trader quiz", hinglish: "Trader quiz" } },
];

export function SiteShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const en = locale === "en";
  return (
    <div lang={langTag[locale]} className="flex min-h-dvh flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-0">
      <a href="#main" className="absolute left-3 top-3 z-50 -translate-y-24 rounded-md bg-banner px-4 py-3 font-bold text-on-banner focus:translate-y-0">
        {en ? "Skip to content" : "Seedha content par jao"}
      </a>
      <header className="floor">
        <div className="shell flex min-h-16 items-center justify-between gap-3">
          <Link href={href(locale, "/")} className="flex min-h-11 items-center whitespace-nowrap text-xl font-extrabold leading-none tracking-tight [font-stretch:112%]">
            {brand.name}
          </Link>
          <Suspense fallback={null}>
            <DesktopNav locale={locale} />
          </Suspense>
          <div className="flex items-center gap-1.5">
            <AccountLink locale={locale} />
            <Suspense fallback={null}>
              <LanguageSwitch locale={locale} />
            </Suspense>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <RiskNote locale={locale} />
      <footer className="floor">
        <div className="shell grid gap-8 py-10 md:grid-cols-[1fr_1.4fr] md:py-14">
          <div>
            <p className="text-3xl font-extrabold leading-none tracking-tight [font-stretch:112%]">{brand.name}</p>
            <p className="mt-3 max-w-[34ch] text-muted">{brand.tagline[locale]}</p>
            <p className="mt-5 max-w-[38ch] font-semibold">
              {en
                ? "18+ only. Education, not trade advice. We never message you first and we never hold your money."
                : "Sirf 18+ ke liye. Yeh padhai hai, trade advice nahi. Hum pehle message nahi karte, aur aapka paisa kabhi nahi lete."}
            </p>
          </div>
          <div>
            <ul className="grid grid-cols-2 gap-x-6">
              {footerLinks.map((l) => (
                <li key={l.path}>
                  <Link href={href(locale, l.path)} className="flex min-h-11 items-center font-semibold decoration-accent decoration-2 underline-offset-4 hover:underline">
                    {l.label[locale]}
                  </Link>
                </li>
              ))}
              {process.env.NEXT_PUBLIC_API_MODE === "live" && (
                <li>
                  {/* A backend page that works without signing in, as the app stores ask for. */}
                  <a href="/api/account/delete" className="flex min-h-11 items-center font-semibold decoration-accent decoration-2 underline-offset-4 hover:underline">
                    {en ? "Delete my account" : "Mera account delete karo"}
                  </a>
                </li>
              )}
              {isSet(brand.social.instagram) && <li className="flex min-h-11 items-center">Instagram: {brand.social.instagram}</li>}
              {isSet(brand.social.youtube) && <li className="flex min-h-11 items-center">YouTube: {brand.social.youtube}</li>}
            </ul>
            <div className="mt-3 border-t border-rule pt-3">
              <MotionSwitch locale={locale} />
            </div>
          </div>
        </div>
      </footer>
      <Suspense fallback={null}>
        <TabBar locale={locale} />
      </Suspense>
      <PageState locale={locale} />
    </div>
  );
}
