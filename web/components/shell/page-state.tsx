"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { Locale } from "@/lib/contracts";
import { href, langTag, swapLocale } from "@/lib/ui/i18n";
import { accountStore } from "@/lib/ui/store";

/** Keeps the page language right after moving between languages without a reload. */
export function PageLanguage({ locale }: { locale: Locale }) {
  useEffect(() => {
    document.documentElement.lang = langTag[locale];
  }, [locale]);
  return null;
}

export function LanguageSwitch({ locale }: { locale: Locale }) {
  const other: Locale = locale === "en" ? "hinglish" : "en";
  return (
    <Link href={swapLocale(usePathname())} lang={langTag[other]} hrefLang={langTag[other]} className="flex min-h-11 items-center px-2 font-bold hover:text-gold">
      {other === "en" ? "English" : "Hinglish"}
    </Link>
  );
}

export function AccountLink({ locale, label }: { locale: Locale; label: string }) {
  const { signedIn } = accountStore.use();
  return (
    <Link href={href(locale, "/sign-in")} className="flex min-h-11 items-center px-2 font-bold hover:text-gold">
      {signedIn ? "Account" : label}
    </Link>
  );
}
