"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { Locale } from "@/lib/contracts";
import { href, langTag, swapLocale, type Text } from "@/lib/ui/i18n";
import { Icon, type IconName } from "./icons";

interface NavItem {
  path: string;
  icon: IconName;
  label: Text;
  /** Other sections that belong to this tab. */
  also?: string[];
}

export const navItems: NavItem[] = [
  { path: "/learn", icon: "learn", label: { en: "Learn", hinglish: "Seekho" }, also: ["/lessons", "/patterns", "/guides", "/glossary"] },
  { path: "/play", icon: "play", label: { en: "Play", hinglish: "Khelo" }, also: ["/quiz"] },
  { path: "/tools", icon: "tools", label: { en: "Tools", hinglish: "Tools" }, also: ["/simulator"] },
  { path: "/scam-check", icon: "safety", label: { en: "Safety", hinglish: "Safety" }, also: ["/safety", "/official-handles"] },
  { path: "/progress", icon: "progress", label: { en: "Progress", hinglish: "Progress" } },
];

function isActive(item: NavItem, pathname: string) {
  const bare = pathname.replace(/^\/hinglish(?=\/|$)/, "") || "/";
  return [item.path, ...(item.also ?? [])].some((p) => bare === p || bare.startsWith(`${p}/`));
}

const mainLabel: Text = { en: "Main", hinglish: "Main menu" };

export function DesktopNav({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  return (
    <nav aria-label={mainLabel[locale]} className="hidden md:block">
      <ul className="flex gap-1">
        {navItems.map((item) => (
          <li key={item.path}>
            <Link
              href={href(locale, item.path)}
              aria-current={isActive(item, pathname) ? "page" : undefined}
              className="block rounded-md px-3 py-2.5 text-lg font-semibold decoration-accent decoration-[3px] underline-offset-8 hover:underline aria-[current=page]:underline"
            >
              {item.label[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Thumb-reach tabs. Research found small-city users miss a hidden menu. */
export function TabBar({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  return (
    <nav aria-label={mainLabel[locale]} className="page fixed inset-x-0 bottom-0 z-40 border-t-2 border-rule pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {navItems.map((item) => (
          <li key={item.path}>
            <Link
              href={href(locale, item.path)}
              aria-current={isActive(item, pathname) ? "page" : undefined}
              className="flex min-h-15 flex-col items-center justify-center gap-0.5 text-sm font-semibold text-muted aria-[current=page]:bg-floor aria-[current=page]:text-[var(--on-floor)]"
            >
              <Icon name={item.icon} />
              {item.label[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function LanguageSwitch({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const other: Locale = locale === "en" ? "hinglish" : "en";
  return (
    <Link href={swapLocale(pathname)} lang={langTag[other]} hrefLang={langTag[other]} className="flex min-h-11 items-center rounded-md border-2 border-current px-3 text-base font-bold">
      {other === "en" ? "English" : "Hinglish"}
    </Link>
  );
}

/** Sets the page language, and ends the opening animation on the first touch, key or scroll. */
export function PageState({ locale }: { locale: Locale }) {
  useEffect(() => {
    const root = document.documentElement;
    root.lang = langTag[locale];
    const events = ["pointerdown", "keydown", "scroll"] as const;
    const finish = () => {
      root.dataset.intro = "done";
      events.forEach((e) => window.removeEventListener(e, finish));
    };
    events.forEach((e) => window.addEventListener(e, finish, { passive: true }));
    const timer = setTimeout(finish, 2500);
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, finish));
    };
  }, [locale]);
  return null;
}
