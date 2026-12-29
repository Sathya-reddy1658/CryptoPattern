"use client";

import { useState } from "react";
import type { ArtProps } from "./art";

/** Made-up scam messages. A tap stamps each one with what gives it away. */
export default function Phone({ d, beat, alt }: ArtProps<"phone">) {
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set());
  return (
    <div className="k-phone" role="group" aria-label={alt}>
      <p>{d.from}</p>
      {d.messages.map((m, i) => (
        <button key={m.text} type="button" className="k-message" data-on={beat >= 0} data-seen={seen.has(i)} style={{ transitionDelay: `${i * 140}ms` }} onClick={() => setSeen((s) => new Set(s).add(i))}>
          <b>{m.who}</b>
          <span>{m.text}</span>
          <em>{seen.has(i) ? m.tell : d.tap}</em>
        </button>
      ))}
    </div>
  );
}
