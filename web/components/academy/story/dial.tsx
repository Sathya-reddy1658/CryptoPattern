const spot = (v: number, r: number) => [200 - r * Math.cos((v / 100) * Math.PI), 190 - r * Math.sin((v / 100) * Math.PI)].map((n) => n.toFixed(1)).join(" ");
/** A half-round gauge from 0 to 100, drawn with fine lines. The parts under 30 and over 70 are marked. */
export const Dial = ({ value, alt }: { value: number; alt: string }) => (
  <svg viewBox="0 0 400 204" role="img" aria-label={alt} className="dial">
    <path d={`M${spot(30, 160)}A160 160 0 0 1 ${spot(70, 160)}`} fill="none" stroke="#5b6076" strokeWidth={3} />
    <path d={`M${spot(0, 160)}A160 160 0 0 1 ${spot(30, 160)}M${spot(70, 160)}A160 160 0 0 1 ${spot(100, 160)}`} fill="none" stroke="var(--gold)" strokeWidth={5} />
    <path d={Array.from({ length: 21 }, (_, i) => `M${spot(i * 5, 150)}L${spot(i * 5, i % 2 ? 143 : 134)}`).join("")} stroke="#8b90a5" strokeWidth={2} />
    {[0, 30, 50, 70, 100].map((v) => {
      const [x, y] = spot(v, 113).split(" ");
      return (
        <text key={v} x={x} y={+y + 5} textAnchor="middle" fill="#a9adbd" fontSize={17} fontWeight={650}>
          {v}
        </text>
      );
    })}
    <path d={`M200 190L${spot(value, 142)}`} stroke="#f6f1e8" strokeWidth={4} strokeLinecap="round" />
    <circle cx={200} cy={190} r={8} fill="#f6f1e8" />
  </svg>
);
