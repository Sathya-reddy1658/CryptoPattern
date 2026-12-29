import { bodyBox, isUp, layoutChart } from "@/lib/ui/chart";
import { patternShape } from "@/lib/ui/pattern-shapes";

/** Small flat drawing of a pattern for lists. Server-rendered, no script. */
export function PatternIcon({ slug, className = "" }: { slug: string; className?: string }) {
  const s = patternShape(slug);
  if (!s) return null;
  const lead = s.core.length > 5 ? [] : s.lead.slice(-3);
  const all = [...lead, ...s.core];
  const l = layoutChart(all, { height: 240, after: 0 });
  const slot = 400 / Math.max(all.length, 6);
  const shift = (400 - slot * all.length) / 2;
  const width = slot * 0.62;
  return (
    <svg viewBox="0 0 400 240" aria-hidden="true" className={className}>
      {all.map((c, i) => {
        const x = shift + (i + 0.5) * slot;
        const { top, height } = bodyBox(c, l);
        const faint = i < lead.length;
        return (
          <g key={i} opacity={faint ? 0.45 : 1}>
            <line x1={x} x2={x} y1={l.y(c.high)} y2={l.y(c.low)} stroke="var(--p-rice)" strokeWidth="5" strokeLinecap="round" />
            <rect x={x - width / 2} y={top} width={width} height={Math.max(6, height)} fill={isUp(c) ? "var(--p-up)" : "var(--p-down)"} stroke="var(--p-rice)" strokeWidth="4" />
            {!isUp(c) && height > 14 && <line x1={x} x2={x} y1={top} y2={top + height} stroke="var(--p-rice)" strokeWidth="4" />}
          </g>
        );
      })}
    </svg>
  );
}
