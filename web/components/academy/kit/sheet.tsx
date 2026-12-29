"use client";

import type { ArtProps } from "./art";
import { at, TEXT } from "./frame";

/** A table that fills in. What matters is marked, what goes gets a line through it. */
export default function Sheet({ d, beat, alt }: ArtProps<"sheet">) {
  const now = d.mark?.filter((m) => m.beat <= beat) ?? [];
  return (
    <div className="k-paper">
      <table aria-label={alt}>
        <caption>{d.title}</caption>
        <tbody>
          {d.rows.map((r, i) => (
            <tr key={i} data-on={beat >= (r.beat ?? 0)} data-mark={now.filter((m) => m.rows.includes(i)).at(-1)?.as} style={{ transitionDelay: `${i * 45}ms` }}>
              <td>{r.left}</td>
              {r.right !== undefined && (
                <td className="num" style={{ color: TEXT[r.ink ?? "plain"] }}>
                  {r.right}
                </td>
              )}
            </tr>
          ))}
        </tbody>
        {d.total && (
          <tfoot>
            <tr>
              <td>{d.total.name}</td>
              <td key={at(d.total.at, beat)} className="num" style={{ color: TEXT[d.total.ink ? at(d.total.ink, beat) : "plain"] }}>
                {at(d.total.at, beat)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
