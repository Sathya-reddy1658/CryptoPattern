"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSignInLink } from "@/components/account/account-menu";
import type { Locale } from "@/lib/contracts";
import { accountStore } from "@/lib/ui/store";
import { useRef, type CSSProperties } from "react";
import type { NavItem } from "@/lib/ui/nav";

/** The longest matching address wins, so a pattern page lights up Patterns and not Academy. */
function useCurrent(items: NavItem[]) {
  const path = usePathname();
  return items
    .filter((i) => path === i.href || path.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.id;
}

export function DesktopNav({ items, label }: { items: NavItem[]; label: string }) {
  const current = useCurrent(items);
  return (
    <nav aria-label={label} className="hidden lg:block">
      <ul className="flex gap-6 xl:gap-8">
        {items.map((i) => (
          <li key={i.id}>
            <Link
              href={i.href}
              aria-current={current === i.id ? "page" : undefined}
              className={`flex min-h-11 items-center whitespace-nowrap font-semibold decoration-ember decoration-2 underline-offset-8 hover:underline aria-[current=page]:underline ${i.id === "pro" ? "text-gold" : ""}`}
            >
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Five keys at the bottom of a phone. The last one slides the rest of the desk up. */
export function PhoneNav({ items, more, locale, words }: { items: NavItem[]; more: NavItem[]; locale: Locale; words: { signIn: string; quick: string; more: string; close: string } }) {
  const desk = useRef<HTMLDialogElement>(null);
  const current = useCurrent(items);
  const { signedIn } = accountStore.use();
  const signIn = useSignInLink(locale);
  const close = () => desk.current?.close();
  const key = "flex min-h-15 w-full flex-col items-center justify-center gap-1 text-sm font-semibold";
  return (
    <>
      <nav aria-label={words.quick} className="fixed inset-x-0 bottom-0 z-50 border-t border-gold/30 bg-[#07080d] pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid auto-cols-fr grid-flow-col">
          {items.map((i) => (
            <li key={i.id}>
              <Link href={i.href} aria-current={current === i.id ? "page" : undefined} className={`${key} aria-[current=page]:text-gold ${i.id === "pro" ? "text-gold" : ""}`}>
                <Glyph id={i.id} />
                {i.label}
              </Link>
            </li>
          ))}
          <li>
            <button type="button" aria-haspopup="dialog" className={key} onClick={() => desk.current?.showModal()}>
              <Glyph id="more" />
              {words.more}
            </button>
          </li>
        </ul>
      </nav>
      <dialog
        ref={desk}
        aria-label={words.more}
        onClick={(e) => e.target === desk.current && close()}
        className="desk fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto bg-[#0b0d14] text-fg shadow-[0_-1px_0_var(--gold),0_-30px_80px_rgb(255_107_26/0.25)] backdrop:bg-black/70 lg:hidden"
      >
        <div className="shell pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3">
          <div className="flex min-h-12 items-center justify-between">
            {signedIn ? (
              <span />
            ) : (
              <Link href={signIn} onClick={close} className="btn btn-solid !min-h-11">
                {words.signIn}
              </Link>
            )}
            <button type="button" onClick={close} className="min-h-11 px-2 font-semibold">
              {words.close}
            </button>
          </div>
          <ul className="grid grid-cols-2 gap-x-6">
            {more.filter((i) => signedIn || i.id !== "account").map((i, n) => (
              <li key={i.id} style={{ "--i": n } as CSSProperties} className="border-b border-rule">
                <Link href={i.href} onClick={close} className="display flex min-h-16 items-center text-[1.4rem] active:text-gold">
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}

const glyphs: Record<string, string> = {
  signals: "M6 4v16M6 8v8M12 2v20M12 6v7M18 6v14M18 10v6",
  academy: "M3 20h5v-5h5v-5h5V5h3",
  paper: "M4 20 20 4M14 4h6v6M4 12v8h8",
  pro: "m12 3 2.6 6 6.4.5-4.9 4.2 1.5 6.3-5.6-3.4L6.4 20l1.5-6.3L3 9.5 9.4 9z",
  more: "M4 7h16M4 12h16M4 17h16",
};
function Glyph({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={glyphs[id]} />
    </svg>
  );
}
