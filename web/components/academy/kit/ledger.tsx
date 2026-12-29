"use client";

import type { ArtProps } from "./art";
import { Frame } from "./solid";

/** One list, many copies. Beat 1 writes your line in all of them; beat 2 shows whose name is really on it. */
export default function Ledger({ d, beat, alt }: ArtProps<"ledger">) {
  const line = 34;
  const swapped = beat >= 2;
  const sheet = (k: number) => {
    const front = k === 0;
    const x = 26 + k * 36;
    const y = 118 - k * 44;
    return (
      <g key={k} transform={`translate(${x} ${y})`}>
        <g className="k-sheet" style={{ animationDelay: `${k * 0.15}s` }}>
          <rect x={6} y={8} width={280} height={250} fill="#000" opacity={0.3} />
          <rect width={280} height={250} fill={front ? "#f3ead9" : k === 1 ? "#cfc6b6" : "#a49d90"} />
          <rect width={280} height={38} fill="var(--room)" opacity={front ? 1 : 0.7} />
          {front && (
            <>
              <text x={14} y={25} fontSize={16} className="k-word" fill="#fff">
                {d.head[0]}
              </text>
              <text x={266} y={25} fontSize={16} textAnchor="end" className="k-word" fill="#fff">
                {d.head[1]}
              </text>
            </>
          )}
          {d.rows.map(([who, much], i) => (
            <g key={who} transform={`translate(0 ${64 + i * line})`} fill="#2a241b">
              {front ? (
                <>
                  <text x={14} fontSize={17} className="k-word">
                    {who}
                  </text>
                  <text x={266} fontSize={17} textAnchor="end" className="k-word">
                    {much}
                  </text>
                </>
              ) : (
                <rect x={200} y={-9} width={66} height={7} opacity={0.4} />
              )}
              <path d="M12 11H268" stroke="#2a241b" opacity={0.18} />
            </g>
          ))}
          <g transform={`translate(0 ${64 + d.rows.length * line})`}>
            <g className="k-write" data-on={beat >= 1} style={{ transitionDelay: `${k * 260}ms` }}>
              <rect x={0} y={-24} width={280} height={40} fill={swapped && front ? "var(--down)" : "var(--gold)"} className="k-paint" />
              {front && (
                <>
                  <text x={14} y={3} fontSize={19} className="k-big" fill="#1d1000">
                    {swapped ? d.other : d.mine[0]}
                  </text>
                  <text x={266} y={3} fontSize={19} textAnchor="end" className="k-big" fill="#1d1000">
                    {d.mine[1]}
                  </text>
                </>
              )}
            </g>
          </g>
        </g>
      </g>
    );
  };
  return (
    <Frame alt={alt}>
      {[2, 1, 0].map(sheet)}
      <text x={26} y={394} fontSize={17} className="k-word" fill="var(--room-2)">
        {d.note}
      </text>
    </Frame>
  );
}
