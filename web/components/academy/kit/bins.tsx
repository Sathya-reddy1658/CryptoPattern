"use client";

import type { ArtProps } from "./art";
import { Frame, HAIR, INK, T, TEXT } from "./frame";

const LINE = 34;
/** Sorting: every name moves under the heading it belongs to. */
export default function Bins({ d, beat, alt }: ArtProps<"bins">) {
  const cols = d.bins.length > 3 ? 2 : d.bins.length;
  const wide = 400 / cols;
  const most = (k: number) => Math.max(...d.bins.slice(k * cols, k * cols + cols).map((_, i) => d.items.filter((x) => x.bin === k * cols + i).length));
  const rows = Array.from({ length: Math.ceil(d.bins.length / cols) }, (_, k) => 78 + most(k) * LINE);
  const top = (k: number) => rows.slice(0, k).reduce((a, b) => a + b, 0);
  return (
    <Frame alt={alt} tall={Math.max(250, top(rows.length))}>
      {d.bins.map((b, k) => {
        const [x, y, w] = [(k % cols) * wide, top(Math.floor(k / cols)), wide - 14];
        return (
          <g key={b.name} transform={`translate(${x} ${y})`}>
            <T x={0} y={24} anchor="start" size={cols > 2 ? 20 : 25} big ink={TEXT[b.ink]}>
              {b.name}
            </T>
            {b.say && (
              <T x={0} y={45} anchor="start" size={16} ink="var(--soft)">
                {b.say}
              </T>
            )}
            <path d={`M0 56H${w}`} stroke={INK[b.ink]} strokeWidth={2} />
            {d.items
              .filter((i) => i.bin === k)
              .map((item, i) => (
                <g key={item.name} className="k-line" data-on={beat >= item.beat} style={{ transitionDelay: `${i * 90}ms` }}>
                  <T x={0} y={56 + i * LINE + 23} anchor="start" size={cols > 2 ? 16 : 18}>
                    {item.name}
                  </T>
                  <path d={`M0 ${56 + (i + 1) * LINE}H${w}`} stroke={HAIR} strokeWidth={0.8} />
                </g>
              ))}
          </g>
        );
      })}
    </Frame>
  );
}
