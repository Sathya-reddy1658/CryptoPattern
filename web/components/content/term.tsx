"use client";

import Link from "next/link";
import { useId, useRef, type ReactNode } from "react";

/** A word you can tap for its meaning without leaving the lesson. Without scripts it is a normal link. */
export function Term({ href, meaning, more, children }: { href: string; meaning: string; more: string; children: ReactNode }) {
  const id = useId();
  const box = useRef<HTMLSpanElement>(null);
  return (
    <>
      <a
        href={href}
        aria-describedby={id}
        className="term"
        onClick={(e) => {
          const pop = box.current;
          if (!pop?.showPopover || e.metaKey || e.ctrlKey) return;
          e.preventDefault();
          const at = e.currentTarget.getClientRects()[0];
          pop.showPopover();
          const width = pop.offsetWidth;
          pop.style.left = `${Math.max(12, Math.min(innerWidth - width - 12, at.left))}px`;
          pop.style.top = `${at.bottom + pop.offsetHeight + 90 > innerHeight ? at.top - pop.offsetHeight - 8 : at.bottom + 8}px`;
        }}
      >
        {children}
      </a>
      <span ref={box} id={id} popover="auto" className="term-box">
        <span className="block">{meaning}</span>
        <Link href={href} className="mt-2 inline-flex min-h-11 items-center">
          {more}
        </Link>
      </span>
    </>
  );
}
