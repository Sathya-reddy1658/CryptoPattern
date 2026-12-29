"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/contracts";
import { langTag, swapLocale } from "@/lib/ui/i18n";

export function LanguageSwitch({ locale }: { locale: Locale }) {
  const other: Locale = locale === "en" ? "hinglish" : "en";
  return (
    <Link href={swapLocale(usePathname())} lang={langTag[other]} hrefLang={langTag[other]} className="m-bar-language">
      {other === "en" ? "English" : "Hinglish"}
    </Link>
  );
}
