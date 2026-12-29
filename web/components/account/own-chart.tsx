import type { JournalTrade } from "@/lib/contracts";

/** The person's last trades as their own little chart: each candle opens where the one before it closed. */
export function OwnChart({ trades, label }: { trades: JournalTrade[]; label: string }) {
  const list = trades.filter((t) => t.result !== null && !t.paper).slice(0, 24).reverse();
  if (!list.length) return null;
  const steps = list.map((t, i) => {
    const from = list.slice(0, i).reduce((n, x) => n + x.result!, 0);
    return { id: t.id, from, to: from + t.result! };
  });
  const top = Math.max(0, ...steps.map((s) => Math.max(s.from, s.to)));
  const low = Math.min(0, ...steps.map((s) => Math.min(s.from, s.to)));
  const y = (v: number) => 4 + ((top - v) / Math.max(0.0001, top - low)) * 92;
  const w = 300 / Math.max(10, list.length);
  return (
    <svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label={label} className="own-chart">
      <line x1={0} x2={300} y1={y(0)} y2={y(0)} stroke="var(--gold)" strokeOpacity={0.5} vectorEffect="non-scaling-stroke" strokeDasharray="4 5" />
      {steps.map((s, i) => (
        <rect key={s.id} x={i * w + w * 0.18} width={w * 0.64} y={Math.min(y(s.from), y(s.to))} height={Math.max(1.5, Math.abs(y(s.from) - y(s.to)))} fill={s.to >= s.from ? "var(--up)" : "var(--down)"} style={{ "--i": i } as React.CSSProperties} />
      ))}
    </svg>
  );
}
