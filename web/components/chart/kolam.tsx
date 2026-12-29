import { makeKolam } from "@/lib/ui/kolam";

const POWDERS = ["var(--floor-accent)", "var(--floor-down)", "var(--floor-up)", "var(--floor-accent)", "var(--floor-down)"];

/** Kolam lines, optionally filled with coloured powder. Decoration only, so screen readers skip it. */
export function KolamArt({ n = 7, seed, className = "", animate = false, colored = false }: { n?: number; seed: number; className?: string; animate?: boolean; colored?: boolean }) {
  const k = makeKolam(n, seed);
  const mid = k.size / 2;
  // Group cells by distance from the centre so the figure can settle ring by ring.
  const rings = new Map<number, string[]>();
  k.dots.forEach((d, i) => {
    const ring = Math.round((Math.abs(d.x - mid) + Math.abs(d.y - mid)) / 40);
    rings.set(ring, [...(rings.get(ring) ?? []), k.paths[i]]);
  });
  return (
    <svg viewBox={`0 0 ${k.size} ${k.size}`} aria-hidden="true" className={`kolam ${animate ? "kolam-in" : ""} ${className}`}>
      {[...rings].map(([ring, paths]) => (
        <g key={ring} style={{ "--ring": ring } as React.CSSProperties}>
          <path d={paths.join("")} style={colored ? { fill: POWDERS[ring % POWDERS.length] } : undefined} />
        </g>
      ))}
      <g fill="currentColor" style={{ "--ring": 0 } as React.CSSProperties}>
        {k.dots.map((d) => (
          <circle key={`${d.x}-${d.y}`} cx={d.x} cy={d.y} r="2.6" />
        ))}
      </g>
    </svg>
  );
}
