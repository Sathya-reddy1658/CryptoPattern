import type { CSSProperties } from "react";

/** A headline whose letters land one by one. Screen readers and search engines get the plain sentence. */
export function Slam({ lines, topic }: { lines: string[]; topic: string }) {
  const words = lines.flatMap((line, l) => line.split(" ").map((word, w) => ({ word, line: l, first: w === 0, key: `${l}-${w}` })));
  const starts = words.map((_, i) => words.slice(0, i).reduce((n, w) => n + w.word.length, 0));
  return (
    <h1>
      <span className="sr-only">{topic} {lines.join(" ")}</span>
      <span aria-hidden>
        {lines.map((_, l) => (
          <span key={l} className="block">
            {words.map((w, i) =>
              w.line !== l ? null : (
                <span key={w.key}>
                  {!w.first && " "}
                  <span className="slam inline-block whitespace-nowrap">
                    {[...w.word].map((letter, k) => (
                      <span key={k} className={l === lines.length - 1 ? "fire-text" : undefined} style={{ "--i": starts[i] + k } as CSSProperties}>
                        {letter}
                      </span>
                    ))}
                  </span>
                </span>
              ),
            )}
          </span>
        ))}
      </span>
    </h1>
  );
}
