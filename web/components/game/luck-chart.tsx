import type { Locale } from "@/lib/contracts";
import { coinTossOdds, luckRange } from "@/lib/ui/progress";

/** Little heaps of powder dots: how often a coin gets each score, and where the player sits. */
export function LuckChart({ played, correct, locale, p = 0.5 }: { played: number; correct: number | null; locale: Locale; p?: number }) {
  const odds = coinTossOdds(played, p);
  const [lo, hi] = luckRange(played, undefined, p);
  const spread = Math.ceil(Math.sqrt(played * p * (1 - p)) * 4);
  const from = played <= 20 ? 0 : Math.max(0, Math.min(correct ?? played, Math.round(played * p) - spread));
  const to = played <= 20 ? played : Math.min(played, Math.max(correct ?? 0, Math.round(played * p) + spread));
  const scores = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const max = Math.max(...odds);
  const col = 300 / scores.length;
  const r = Math.min(5, col * 0.36);
  const levels = 9;
  const base = 8 + levels * (r * 2 + 2);
  const en = locale === "en";
  const label = en
    ? `Out of ${played} coin tosses, luck alone usually gets ${lo} to ${hi} right.${correct === null ? "" : ` You got ${correct}.`}`
    : `${played} baar sikka uchhalo toh aam taur par ${lo} se ${hi} sahi aate hain.${correct === null ? "" : ` Aapke ${correct} sahi hain.`}`;
  return (
    <figure>
      <svg viewBox={`0 0 300 ${base + 30}`} role="img" aria-label={label} className="w-full max-w-md">
        {scores.map((k, i) => {
          const x = (i + 0.5) * col;
          const count = Math.max(1, Math.round((odds[k] / max) * levels));
          const you = k === correct;
          return (
            <g key={k}>
              {Array.from({ length: count }, (_, j) => (
                <circle key={j} cx={x} cy={base - r - j * (r * 2 + 2)} r={r} fill={you ? "var(--p-accent)" : k >= lo && k <= hi ? "var(--fg)" : "var(--rule)"} />
              ))}
              {(you || scores.length <= 11 || k % 5 === 0) && (
                <text x={x} y={base + 18} textAnchor="middle" fontSize="14" fontWeight={you ? 800 : 500} fill="var(--fg)">
                  {k}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 max-w-[42ch] text-base text-muted">{label}</figcaption>
    </figure>
  );
}
