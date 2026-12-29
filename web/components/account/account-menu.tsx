"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { Locale } from "@/lib/contracts";
import { signOut } from "@/lib/ui/api";
import { href } from "@/lib/ui/i18n";
import type { NavItem } from "@/lib/ui/nav";
import { accountStore, progressStore, syncState } from "@/lib/ui/store";

const words = {
  en: { open: "Your account", pro: "PRO member", free: "Free plan", lit: "{n} of 40 lessons done", out: "Sign out", saving: "Saving…", saved: "Saved to your account", failed: "Not saved yet. We try again when you are online.", outFailed: "Could not sign out. Check your internet." },
  hinglish: { open: "Aapka account", pro: "PRO member", free: "Free plan", lit: "40 mein se {n} lesson ho gaye", out: "Sign out karo", saving: "Save ho raha hai…", saved: "Account mein save hai", failed: "Abhi save nahi hua. Online aate hi phir try karenge.", outFailed: "Sign out nahi hua. Internet check karo." },
} as const;

/** Where "Sign in" should bring people back to. */
export function useSignInLink(locale: Locale) {
  const path = usePathname();
  const to = href(locale, "/sign-in");
  return path === to || path === href(locale, "/") ? to : `${to}?next=${encodeURIComponent(path)}`;
}

/** Small and honest: did the last change reach the account? */
export function SyncNote({ locale }: { locale: Locale }) {
  const state = syncState.use();
  const { signedIn } = accountStore.use();
  if (!signedIn || state === "idle") return null;
  return (
    <p role="status" className={`text-base ${state === "failed" ? "text-gold" : "text-muted"}`}>
      {words[locale][state]}
    </p>
  );
}

/** "Sign in" for visitors. For members, their letter, a gold mark for PRO, and a menu. */
export function AccountMenu({ locale, label, items }: { locale: Locale; label: string; items: NavItem[] }) {
  const w = words[locale];
  const { signedIn, letter, pro } = accountStore.use();
  const done = progressStore.use().lessons.filter((l) => l.status === "completed").length;
  const signIn = useSignInLink(locale);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => !root.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  if (!signedIn)
    return (
      <Link href={signIn} className="btn btn-solid !min-h-11 shrink-0 whitespace-nowrap !px-3 !text-base sm:!px-5" style={{ "--cut": "9px" } as React.CSSProperties}>
        {label}
      </Link>
    );
  return (
    <div ref={root} className="relative">
      <button ref={button} type="button" aria-label={w.open} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex min-h-11 items-center gap-2">
        {pro && <span className="tag tag-example max-sm:hidden">PRO</span>}
        {/* The person's own candle: lit from the bottom as far as they are in the course. */}
        <span className="relative grid h-11 w-9 place-items-center">
          <span aria-hidden className={`absolute inset-y-0 w-0.5 ${pro ? "bg-gold" : "bg-white/60"}`} />
          <span className={`relative grid h-8 w-9 place-items-center overflow-hidden outline-2 ${pro ? "bg-[#2b1f0a] outline-gold" : "bg-[var(--night-3)] outline-white/60"}`}>
            <span aria-hidden className={`absolute inset-x-0 bottom-0 ${pro ? "bg-gradient-to-t from-[#8a5a10] to-[#c98f1e]" : "bg-gradient-to-t from-[#8c2f0a] to-[#c8501a]"}`} style={{ height: `${Math.min(100, (done / 40) * 100)}%` }} />
            <span className="display relative text-lg [text-shadow:0_0_5px_#000,0_0_2px_#000]">{letter}</span>
          </span>
          {pro && <span className="absolute -bottom-1.5 bg-black px-1 text-[0.6875rem] font-bold leading-4 text-gold sm:hidden">PRO</span>}
        </span>
      </button>
      <div id={id} hidden={!open} className="menu-desk absolute right-0 top-[calc(100%+0.5rem)] max-h-[calc(100dvh-6rem)] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto bg-[#141722] p-2 shadow-[inset_0_3px_0_var(--gold),0_24px_70px_#000]">
        <div className="px-3 pb-3 pt-3">
          <p className={`display text-xl ${pro ? "text-gold" : ""}`}>{pro ? w.pro : w.free}</p>
          <span aria-hidden className="mt-3 flex h-6 items-end gap-0.5">
            {Array.from({ length: 40 }, (_, i) => (
              <span key={i} className={`flex-1 ${i < done ? (i > 31 ? "bg-gold" : "bg-ember") : "bg-white/20"}`} style={{ height: `${30 + i * 1.75}%` }} />
            ))}
          </span>
          <p className="num mt-2 text-base text-muted">{w.lit.replace("{n}", String(done))}</p>
        </div>
        <ul className="border-t border-rule pt-1">
          {items.map((i) => (
            <li key={i.id}>
              <Link href={i.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center px-3 font-semibold hover:bg-white/10">
                {i.label}
              </Link>
            </li>
          ))}
          <li className="mt-1 border-t border-rule pt-1">
            <button
              type="button"
              className="flex min-h-12 w-full items-center px-3 text-left font-semibold hover:bg-white/10"
              onClick={async () => {
                try {
                  await signOut();
                  setOpen(false);
                } catch {
                  setFailed(true);
                }
              }}
            >
              {w.out}
            </button>
          </li>
        </ul>
        <div className="px-3 pb-2 pt-1">{failed ? <p role="alert">{w.outFailed}</p> : <SyncNote locale={locale} />}</div>
      </div>
    </div>
  );
}
