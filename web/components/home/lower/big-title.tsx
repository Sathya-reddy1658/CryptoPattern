import { Lit } from "@/components/ui/lit";
import { litLines } from "@/lib/ui/lit-words";

/** A headline the size of a poster. Each sentence rises out of its own slot, tied to the scroll. */
export function BigTitle({ id, text, className = "", as: Tag = "h2" }: { id: string; text: string; className?: string; as?: "h1" | "h2" }) {
  return (
    <Tag id={id} className={`big ${className}`}>
      {litLines(text).map((line, i) => (
        <span key={i} className="big-slot">
          <span className="big-line">
            <Lit text={line} />{" "}
          </span>
        </span>
      ))}
    </Tag>
  );
}
/** The next section arrives as a row of rising candles in its own colour. */
export function Wipe({ to }: { to: string }) {
  return (
    <div aria-hidden className="wipe" style={{ color: to }}>
      {Array.from({ length: 24 }, (_, i) => (
        <span key={i} style={{ "--lag": `${((i * 7) % 11) * 4}%`, "--tall": `${40 + ((i * 37) % 60)}%` } as React.CSSProperties} />
      ))}
    </div>
  );
}
