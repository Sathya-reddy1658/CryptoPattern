import type { Glyph } from "@/lib/ui/glyph";

/** The small drawing of a lesson, a word or a guide. It redraws itself when its card is touched. With an `id`, another place can show it again. */
export function Drawing({ g, className = "", id }: { g: Glyph; className?: string; id?: string }) {
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="none" aria-hidden className={`drawing ${className}`}>
      <g id={id}>
        {g.plain && <path d={g.plain} className="d-plain" />}
        {g.down && <path d={g.down} fill="var(--down)" />}
        {g.up && <path d={g.up} fill="var(--up)" />}
        {g.gold && <path d={g.gold} fill="var(--room-2)" />}
        {g.line && <path d={g.line} className="d-line" />}
      </g>
    </svg>
  );
}
