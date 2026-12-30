import { Title } from "@/components/ui/lit";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Locale } from "@/lib/contracts";
import type { Glyph } from "@/lib/ui/glyph";
import { glyphFor } from "@/lib/ui/openings";
import { Drawing } from "./drawing";

/** The way onward at the end of a page: large, lit by what is behind it. */
export function Door({ eyebrow, title, to, art, style, children }: { eyebrow: string; title: string; to: string; art: Glyph; style?: CSSProperties; children?: ReactNode }) {
  return (
    <section className="next" style={style}>
      <div className="next-door">
        <Drawing g={art} />
        <div className="shell">
          <p className="eyebrow">{eyebrow}</p>
          <h2>
            <Link href={to}>
              <Title>{title}</Title>
            </Link>
          </h2>
          {children}
          <span aria-hidden className="next-arrow">
            →
          </span>
        </div>
      </div>
    </section>
  );
}

/** Links to read next, each with the small drawing of its page. */
export function Related({ label, links, locale }: { label: string; links: { href: string; title: string }[]; locale: Locale }) {
  if (!links.length) return null;
  return (
    <nav aria-label={label}>
      <p className="text-lg font-semibold">{label}</p>
      <ul className="word-row">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="word-chip">
              <Drawing g={glyphFor(l.href, locale)} />
              <span>{l.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
