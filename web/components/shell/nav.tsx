"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import { useSignInLink } from "@/components/account/account-menu";
import type { Locale } from "@/lib/contracts";
import { href, langTag, swapLocale } from "@/lib/ui/i18n";
import type { NavItem, NavRoom } from "@/lib/ui/nav";
import { accountStore } from "@/lib/ui/store";
import type { ArtId } from "./art";
import { ReadingMark } from "./logo";
import type { RoomId } from "./room-preview";

// The pictures and live previews are only fetched when somebody reaches for a menu. The links are always in the page.
const load = () => import("./room-preview");
const RoomPreview = dynamic(() => load().then((m) => m.RoomPreview), { ssr: false });
const art = () => import("./art");
const Art = dynamic(() => art().then((m) => m.Art), { ssr: false });
const NextLesson = dynamic(() => load().then((m) => m.NextLessonLine), { ssr: false });

const under = (path: string, i: NavItem) => path === i.href || path.startsWith(`${i.href}/`);
/** The longest matching address wins, so a pattern page lights up Patterns and not Academy. */
const currentOf = (path: string, items: NavItem[]) => items.filter((i) => under(path, i)).sort((a, b) => b.href.length - a.href.length)[0]?.id;

/**
 * Tells the menu which page is open. It waits on its own, because a menu that waits for the address is sent to the
 * browser hidden, and stays hidden without JavaScript.
 */
function Path({ onPath }: { onPath: (path: string) => void }) {
  const path = usePathname();
  useEffect(() => onPath(path), [path, onPath]);
  return null;
}

/** Four things. Three of them open: with a mouse by pointing, on any device and keyboard with the small arrow. */
export function DesktopNav({ rooms, label, locale }: { rooms: NavRoom[]; label: string; locale: Locale }) {
  const [path, setPath] = useState("");
  const page = currentOf(path, rooms.flatMap((r) => [r, ...r.inside]));
  const [open, setOpen] = useState<{ id: string; path: string } | null>(null);
  /** Once opened, a panel keeps its picture. */
  const [seen, setSeen] = useState<string[]>([]);
  const box = useRef<HTMLElement>(null);
  const timer = useRef(0);
  // Going to another page closes it.
  const shown = open?.path === path ? open.id : null;
  const show = (id: string | null) => {
    window.clearTimeout(timer.current);
    if (id) setSeen((s) => (s.includes(id) ? s : [...s, id]));
    setOpen(id ? { id, path } : null);
  };
  const soon = (id: string | null, wait: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => show(id), wait);
  };
  useEffect(() => {
    if (!shown) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const inside = box.current?.contains(document.activeElement);
      setOpen(null);
      if (inside) box.current?.querySelector<HTMLElement>(`[aria-controls="room-${shown}"]`)?.focus();
    };
    const away = (e: Event) => !box.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [shown]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <nav ref={box} aria-label={label} className="m-rooms max-lg:hidden" onPointerEnter={() => void load()} onPointerLeave={(e) => e.pointerType === "mouse" && soon(null, 220)}>
      <Suspense fallback={null}>
        <Path onPath={setPath} />
      </Suspense>
      <ul>
        {rooms.map((r) => {
          const here = r.id === page || r.inside.some((i) => i.id === page);
          const rich = r.inside.length > 0;
          return (
            <li key={r.id} data-room={r.id === "paper" ? "signals" : r.id} data-here={here || undefined} data-open={shown === r.id || undefined} className={r.id === "pro" ? "m-room m-room-pro" : "m-room"}>
              <span className="m-room-top" onPointerEnter={(e) => e.pointerType === "mouse" && soon(rich ? r.id : null, shown ? 60 : 120)}>
                <Link href={r.href} onClick={() => show(null)} aria-current={r.id === page ? "page" : here ? "true" : undefined}>
                  {r.label}
                </Link>
                {rich && (
                  <button type="button" aria-expanded={shown === r.id} aria-controls={`room-${r.id}`} aria-label={`${r.label}: ${locale === "en" ? "see inside" : "andar dekho"}`} onClick={() => show(shown === r.id ? null : r.id)}>
                    <svg viewBox="0 0 10 6" aria-hidden fill="none" stroke="currentColor" strokeWidth={2}>
                      <path d="m1 1 4 4 4-4" />
                    </svg>
                  </button>
                )}
              </span>
              {rich && (
                <div id={`room-${r.id}`} className="m-room-panel" data-lenis-prevent>
                  <div className="shell m-room-inside">
                    <div className="m-room-live">{seen.includes(r.id) && <RoomPreview id={r.id as RoomId} locale={locale} on={shown === r.id} onLeave={() => show(null)} />}</div>
                    <ul className="m-room-doors">
                      {r.inside.map((i, n) => (
                        <li key={i.id} style={{ "--i": n } as CSSProperties}>
                          <Link href={i.href} onClick={() => show(null)} aria-current={i.id === page ? "page" : undefined} className="m-door">
                            <span className="m-door-art">{seen.includes(r.id) && <Art id={i.id as ArtId} />}</span>
                            <span className="m-door-name display">{i.label}</span>
                            <span className="m-door-note">{i.note}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

interface PhoneWords {
  signIn: string;
  quick: string;
  menu: string;
  close: string;
  account: string;
  language: string;
}

/** Four keys and, in the middle under the thumb, the candle that opens everything. */
export function PhoneNav({ items, tiles, words, locale, text }: { items: NavItem[]; tiles: NavItem[]; words: NavItem[]; locale: Locale; text: PhoneWords }) {
  const sheet = useRef<HTMLDialogElement>(null);
  // The pictures are small: they come once the page is quiet, so the menu is never empty when it opens.
  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const timer = window.setTimeout(() => ("requestIdleCallback" in window ? window.requestIdleCallback(() => void art(), { timeout: 1500 }) : void art()), 2000);
    return () => window.clearTimeout(timer);
  }, []);
  const [path, setPath] = useState("");
  const page = currentOf(path, [...items, ...tiles, ...words]);
  const [opened, setOpened] = useState(false);
  const close = () => sheet.current?.close();
  const key = (i: NavItem) => (
    <li key={i.id}>
      <Link href={i.href} aria-current={page === i.id ? "page" : undefined} data-room={i.id === "paper" ? "signals" : i.id} className="m-key">
        <Glyph id={i.id} />
        {i.label}
      </Link>
    </li>
  );
  return (
    <>
      <Suspense fallback={null}>
        <Path onPath={setPath} />
      </Suspense>
      <nav aria-label={text.quick} className="m-keys lg:hidden">
        <ul>
          {items.slice(0, 2).map(key)}
          <li>
            <button
              type="button"
              aria-haspopup="dialog"
              className="m-key m-key-menu"
              onPointerDown={() => void Promise.all([art(), load()])}
              onClick={() => {
                setOpened(true);
                sheet.current?.showModal();
              }}
            >
              <span className="m-key-candle">
                <ReadingMark />
              </span>
              {text.menu}
            </button>
            {/* Without JavaScript: the list of all pages at the end of the page. */}
            <a href="#all-pages" className="m-key m-key-menu m-key-plain">
              <span className="m-key-candle">
                <ReadingMark />
              </span>
              {text.menu}
            </a>
          </li>
          {items.slice(2).map(key)}
        </ul>
      </nav>
      <dialog ref={sheet} aria-label={text.menu} data-lenis-prevent className="m-sheet lg:hidden" onClick={(e) => (e.target as Element).closest("a") && close()}>
        <div className="m-sheet-body">
          {opened && <SheetTop locale={locale} text={text} />}
          <ul className="m-tiles">
            {tiles.map((i, n) => (
              <li key={i.id} data-room={i.id} style={{ "--i": n } as CSSProperties} className={`m-tile-${i.id}`}>
                <Link href={i.href} aria-current={page === i.id ? "page" : undefined} className="m-tile">
                  <span className="m-tile-art">{opened && <Art id={i.id as ArtId} />}</span>
                  <span className="display m-tile-name">{i.label}</span>
                  {i.id === "academy" && opened && <NextLesson locale={locale} />}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="m-sheet-words">
            {words.map((i) => (
              <li key={i.id}>
                <Link href={i.href} aria-current={page === i.id ? "page" : undefined}>
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {/* The same place as the key that opened it, so the thumb stays where it is. */}
        <div className="m-sheet-foot">
          <button type="button" onClick={close} className="m-key m-key-menu">
            <span className="m-key-candle">
              <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="square">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </span>
            {text.close}
          </button>
        </div>
      </dialog>
    </>
  );
}

/** Sign in or account, and the other language. */
function SheetTop({ locale, text }: { locale: Locale; text: PhoneWords }) {
  const { signedIn } = accountStore.use();
  const signIn = useSignInLink(locale);
  const other: Locale = locale === "en" ? "hinglish" : "en";
  return (
    <div className="m-sheet-top">
      <Link href={signedIn ? href(locale, "/account") : signIn} className="btn btn-solid !min-h-12">
        {signedIn ? text.account : text.signIn}
      </Link>
      <Link href={swapLocale(usePathname())} lang={langTag[other]} hrefLang={langTag[other]} className="m-sheet-language">
        {text.language}
      </Link>
    </div>
  );
}

const glyphs: Record<string, string> = {
  signals: "M5 9v10M12 4v16M19 7v9",
  academy: "M3 20h5v-5h5v-5h5V5h3",
  paper: "M3 17l5-5 4 3 8-9M20 11V6h-5",
  pro: "m12 3.5 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.9 6.7 19.9l1.2-6L3.4 9.8l6-.7z",
};
function Glyph({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="square" aria-hidden>
      <path d={glyphs[id]} />
      {/* Candle bodies. */}
      {id === "signals" && <path d="M5 12v4M12 8v7M19 10v3" strokeWidth={5} strokeLinecap="butt" />}
    </svg>
  );
}
