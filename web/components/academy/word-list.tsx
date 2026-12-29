"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";

export interface WordGroup {
  id: string;
  name: string;
  words: { slug: string; word: string; meaning: string; href: string }[];
}

/** Type and the list answers. Groups run down the side on a wide screen. */
export function WordList({ groups, search, none }: { groups: WordGroup[]; search: string; none: string }) {
  const [text, setText] = useState("");
  const query = useDeferredValue(text.trim().toLowerCase());
  const shown = groups.map((g) => ({ ...g, words: g.words.filter((w) => !query || `${w.word} ${w.meaning}`.toLowerCase().includes(query)) })).filter((g) => g.words.length);
  return (
    <div>
      <label className="block max-w-xl font-semibold">
        {search}
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} className="field mt-2" />
      </label>
      <div role="status">{!shown.length && <p className="mt-8 text-lg">{none}</p>}</div>
      {shown.map((g) => (
        <section key={g.id} className="mt-14 grid gap-x-12 gap-y-4 lg:grid-cols-[13rem_1fr]">
          <h2 className="part-title lg:sticky lg:top-28 lg:self-start">{g.name}</h2>
          <ul className="grid gap-x-12 md:grid-cols-2">
            {g.words.map((w) => (
              <li key={w.slug} className="border-b border-rule">
                <Link href={w.href} className="group block py-4">
                  <span className="text-lg font-semibold underline decoration-transparent decoration-2 underline-offset-4 group-hover:decoration-room">{w.word}</span>
                  <span className="mt-1 line-clamp-2 text-base text-muted">{w.meaning}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
