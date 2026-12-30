"use client";

import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { useDeferredValue, useState, type CSSProperties, type ReactNode } from "react";
import { skyVars } from "@/lib/ui/sky";

export interface WordGroup {
  id: string;
  name: string;
  words: { slug: string; word: string; meaning: string; href: string }[];
}

/** A word on the big screen, and all of them below. Type and both answer; press the button and the next word draws itself. */
export function WordPlay({ groups, art, words: w, children }: { groups: WordGroup[]; art: Record<string, ReactNode>; words: { search: string; none: string; another: string; open: string }; children: ReactNode }) {
  const [text, setText] = useState("");
  const [turn, setTurn] = useState(0);
  const query = useDeferredValue(text.trim().toLowerCase());
  const shown = groups.map((g, i) => ({ ...g, sky: i + 1, words: g.words.filter((x) => !query || `${x.word} ${x.meaning}`.toLowerCase().includes(query)) })).filter((g) => g.words.length);
  const found = shown.flatMap((g) => g.words.map((x) => ({ ...x, sky: g.sky })));
  // Names that start with the typed letters come first.
  const ranked = query ? [...found].sort((a, b) => Number(b.word.toLowerCase().startsWith(query)) - Number(a.word.toLowerCase().startsWith(query))) : found;
  // Seven is no divisor of 65, so the button visits every word before it repeats one.
  const now = ranked.length ? ranked[(turn * 7 + (query ? 0 : 4)) % ranked.length] : null;
  return (
    <>
      <header className="deck" style={skyVars(now?.sky ?? 1)}>
        <div className="shell deck-in">
          <div className="deck-title">{children}</div>
          <label className="deck-search font-semibold">
            {w.search}
            <input type="search" value={text} onChange={(e) => (setText(e.target.value), setTurn(0))} className="field mt-2" />
          </label>
          <div className="deck-card" role="status">
            {now ? (
              <>
                <svg key={now.slug} viewBox="0 0 160 90" preserveAspectRatio="none" aria-hidden className="drawing drawing-on deck-art">
                  <use href={`#g-${now.slug}`} />
                </svg>
                <div key={`${now.slug}-words`} className="deck-words">
                  <p className="display">{now.word}</p>
                  <p>{now.meaning}</p>
                </div>
              </>
            ) : (
              <p className="deck-words">{w.none}</p>
            )}
          </div>
          <div className="deck-tools">
            <button type="button" className="btn btn-solid" onClick={() => setTurn(turn + 1)}>
              {w.another}
            </button>
            {now && (
              <Link href={now.href} className="link inline-flex min-h-11 items-center">
                {w.open}
              </Link>
            )}
          </div>
        </div>
      </header>
      {groups.map((g, i) => (
        <section key={g.id} className="word-floor" hidden={!shown.some((s) => s.id === g.id)} style={skyVars(i + 1)}>
          <div className="shell">
            <h2>
              <Title>{g.name}</Title>
            </h2>
            <ul>
              {g.words.map((x, k) => (
                <li key={x.slug} hidden={!found.some((f) => f.slug === x.slug)} style={{ "--i": k } as CSSProperties}>
                  <Link href={x.href} className="word-tile">
                    {art[x.slug]}
                    <span className="display">{x.word}</span>
                    <span>{x.meaning}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </>
  );
}
