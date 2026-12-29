import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import assistantEn from "@/content/en/copy/assistant.json";
import assistantHi from "@/content/hinglish/copy/assistant.json";
import { brand, isSet, taglineIn } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { contactReady } from "@/lib/seo";
import { homeCopy } from "@/lib/ui/home-copy";
import { href, langTag } from "@/lib/ui/i18n";
import { navItems } from "@/lib/ui/nav";
import { AccountMenu } from "@/components/account/account-menu";
import { AccountSync } from "@/components/account/account-sync";
import { Assistant } from "@/components/assistant/assistant";
import { BarMotion } from "./bar-motion";
import { CursorTrail } from "./cursor-trail";
import { LogoMark, ReadingMark } from "./logo";
import { MotionSwitch } from "./motion-switch";
import { DesktopNav, PhoneNav } from "./nav";
import { LanguageSwitch } from "./page-state";
import { RiskNote } from "./risk-note";
import "./shell.css";

/** The name on the assistant's button. */
const ASK = { en: "Ask AI", hinglish: "AI se poocho" };
const assistantCopy = { en: assistantEn, hinglish: assistantHi };

export function SiteShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const en = locale === "en";
  const { nav, skipToContent } = homeCopy[locale].common;
  const items = navItems(locale, contactReady());
  return (
    <div lang={langTag[locale]} className="flex min-h-dvh flex-col">
      <a href="#main" className="fixed left-3 top-3 z-[90] -translate-y-24 bg-gold px-4 py-3 font-bold text-black focus:translate-y-0">
        {skipToContent}
      </a>
      <header className="bar">
        <div className="shell flex min-h-17 items-center justify-between gap-3">
          <Link href={href(locale, "/")} className="display flex min-h-11 items-center gap-2.5 whitespace-nowrap text-[1.4rem] max-[380px]:text-[1.1rem]">
            <ReadingMark />
            <span className="max-[345px]:sr-only">{brand.name}</span>
          </Link>
          <DesktopNav rooms={items.rooms} label={en ? "Main" : "Main menu"} locale={locale} />
          <div className="flex items-center gap-2">
            <Suspense fallback={null}>
              <LanguageSwitch locale={locale} />
              <AccountMenu locale={locale} label={nav.signIn} items={items.account} />
            </Suspense>
          </div>
        </div>
        <div aria-hidden className="bar-line">
          <i />
        </div>
        <BarMotion />
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <RiskNote locale={locale} />
      <PhoneNav
        items={items.phone}
        tiles={items.tiles}
        words={items.words}
        locale={locale}
        text={{ signIn: nav.signIn, quick: en ? "Quick links" : "Seedhe links", menu: nav.menu, close: nav.close, account: nav.account, language: nav.language }}
      />
      <Suspense fallback={null}>
        <Assistant locale={locale} test={process.env.ASSISTANT_FAKE === "1"} words={{ label: ASK[locale], open: `${ASK[locale]}. ${assistantCopy[locale].button.aria}` }} />
      </Suspense>
      <footer className="relative z-10 bg-[linear-gradient(rgb(5_6_10/0.82),var(--night)_85%)] max-lg:pb-20">
        <div className="shell grid gap-12 py-16 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <p className="display flex items-center gap-3 text-3xl">
              <LogoMark className="h-12" />
              {brand.name}
            </p>
            <p className="mt-5 max-w-[40ch] text-muted">{taglineIn(locale)}</p>
            <p className="mt-4 max-w-[44ch]">
              {en
                ? "18+ only. For education, not financial advice. We never message you first and we never hold your money."
                : "Sirf 18+ ke liye. Seekhne ke liye hai, financial advice nahi. Hum pehle message nahi karte, aur aapka paisa kabhi nahi lete."}
            </p>
          </div>
          <nav id="all-pages" aria-label={en ? "All pages" : "Saare pages"} className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3">
            {items.footer.map((group, g) => (
              <ul key={g}>
                {group.map((l) => (
                  <li key={l.id}>
                    <Link href={l.href} className="flex min-h-11 items-center font-semibold hover:text-gold">
                      {l.label}
                    </Link>
                  </li>
                ))}
                {g === 2 && process.env.NEXT_PUBLIC_API_MODE === "live" && (
                  <li>
                    {/* A backend page that works without signing in, as the app stores ask for. */}
                    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- an API address, not a page of the site */}
                    <a href="/api/account/delete" className="flex min-h-11 items-center font-semibold hover:text-gold">
                      {en ? "Delete my account" : "Mera account delete karo"}
                    </a>
                  </li>
                )}
                {g === 2 && isSet(brand.social.instagram) && <li className="flex min-h-11 items-center">Instagram: {brand.social.instagram}</li>}
                {g === 2 && isSet(brand.social.youtube) && <li className="flex min-h-11 items-center">YouTube: {brand.social.youtube}</li>}
              </ul>
            ))}
            <MotionSwitch locale={locale} />
          </nav>
        </div>
      </footer>
      <CursorTrail />
      <AccountSync locale={locale} />
    </div>
  );
}
