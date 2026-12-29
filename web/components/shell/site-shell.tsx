import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { brand, isSet } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { homeCopy } from "@/lib/ui/home-copy";
import { href, langTag, type Text } from "@/lib/ui/i18n";
import { LogoMark } from "./logo";
import { MotionSwitch } from "./motion-switch";
import { AccountLink, LanguageSwitch, PageLanguage } from "./page-state";
import { RiskNote } from "./risk-note";

const footerLinks: { path: string; label: Text }[] = [
  { path: "/about", label: { en: "About", hinglish: "Hamare baare mein" } },
  { path: "/risk", label: { en: "Risk", hinglish: "Risk" } },
  { path: "/privacy", label: { en: "Privacy", hinglish: "Privacy" } },
  { path: "/terms", label: { en: "Terms", hinglish: "Terms" } },
];

export function SiteShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const en = locale === "en";
  const { nav, skipToContent } = homeCopy[locale].common;
  // Only pages that exist. Results, How to use and Tools join as they are built.
  const links = [
    [`${href(locale, "/")}#signals`, nav.signals],
    [href(locale, "/academy"), nav.academy],
    [href(locale, "/pro"), nav.pro],
  ];
  return (
    <div lang={langTag[locale]} className="flex min-h-dvh flex-col">
      <a href="#main" className="fixed left-3 top-3 z-[90] -translate-y-24 bg-gold px-4 py-3 font-bold text-black focus:translate-y-0">
        {skipToContent}
      </a>
      <header className="fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-[#05060a] via-[#05060a]/95 via-75% to-transparent">
        <div className="shell flex min-h-17 items-center justify-between gap-3">
          <Link href={href(locale, "/")} className="flex min-h-11 items-center gap-2.5 whitespace-nowrap text-xl font-black leading-none tracking-tight">
            <LogoMark className="h-8" />
            {brand.name}
          </Link>
          <nav aria-label={en ? "Main" : "Main menu"} className="hidden md:block">
            <ul className="flex gap-8">
              {links.map(([to, label]) => (
                <li key={to}>
                  <Link href={to} className="flex min-h-11 items-center font-bold decoration-ember decoration-2 underline-offset-8 hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center">
            <AccountLink locale={locale} label={nav.signIn} />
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
      <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-50 border-t border-gold/40 bg-[#07080d]/95 pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-3">
          {links.map(([to, label]) => (
            <li key={to} className="border-r border-rule last:border-0">
              <Link href={to} className="flex min-h-14 items-center justify-center font-black active:bg-gold active:text-black">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <footer className="relative z-10 bg-bg max-md:pb-16">
        <div className="shell grid gap-10 py-14 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="flex items-center gap-3 text-3xl font-black leading-none">
              <LogoMark className="h-12" />
              {brand.name}
            </p>
            <p className="mt-5 max-w-[40ch] text-muted">{brand.tagline[locale]}</p>
            <p className="mt-4 max-w-[44ch] font-semibold">
              {en
                ? "18+ only. For education, not financial advice. We never message you first and we never hold your money."
                : "Sirf 18+ ke liye. Seekhne ke liye hai, financial advice nahi. Hum pehle message nahi karte, aur aapka paisa kabhi nahi lete."}
            </p>
          </div>
          <div>
            <ul className="grid grid-cols-2 gap-x-6">
              {footerLinks.map((l) => (
                <li key={l.path}>
                  <Link href={href(locale, l.path)} className="flex min-h-11 items-center font-semibold hover:text-gold">
                    {l.label[locale]}
                  </Link>
                </li>
              ))}
              {process.env.NEXT_PUBLIC_API_MODE === "live" && (
                <li>
                  {/* A backend page that works without signing in, as the app stores ask for. */}
                  <a href="/api/account/delete" className="flex min-h-11 items-center font-semibold hover:text-gold">
                    {en ? "Delete my account" : "Mera account delete karo"}
                  </a>
                </li>
              )}
              {isSet(brand.social.instagram) && <li className="flex min-h-11 items-center">Instagram: {brand.social.instagram}</li>}
              {isSet(brand.social.youtube) && <li className="flex min-h-11 items-center">YouTube: {brand.social.youtube}</li>}
            </ul>
            <MotionSwitch locale={locale} />
          </div>
        </div>
      </footer>
      <PageLanguage locale={locale} />
    </div>
  );
}
