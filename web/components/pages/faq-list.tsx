"use client";

import { useState, type ReactNode } from "react";

export interface FaqGroup {
  id: string;
  name: string;
  items: { id: string; q: string; text: string; answer: ReactNode }[];
}

/** Questions in groups. Typing hides what does not match; the answers are in the page from the start. */
export function FaqList({ groups, label, none }: { groups: FaqGroup[]; label: string; none: string }) {
  const [search, setSearch] = useState("");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (i: FaqGroup["items"][number]) => words.every((w) => `${i.q} ${i.text}`.toLowerCase().includes(w));
  const some = groups.some((g) => g.items.some(hit));
  return (
    <div>
      <label className="block max-w-xl font-semibold">
        {label}
        <input type="search" className="field mt-1.5" value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      <p role="status" className="mt-4 min-h-7">
        {some ? "" : none}
      </p>
      {groups.map((g) => (
        <section key={g.id} hidden={!g.items.some(hit)} className="grid gap-x-16 border-t border-rule py-10 lg:grid-cols-[1fr_2.2fr]">
          <h2 className="part-title mb-4 lg:sticky lg:top-28 lg:self-start">{g.name}</h2>
          <div>
            {g.items.map((i) => (
              <details key={i.id} id={i.id} hidden={!hit(i)} open={words.length > 0 || undefined} className="group border-b border-rule">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-5 py-3 text-xl font-semibold hover:text-room-2">
                  {i.q}
                  <span aria-hidden className="text-3xl leading-none text-room transition-transform duration-200 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <div className="pb-6">{i.answer}</div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
