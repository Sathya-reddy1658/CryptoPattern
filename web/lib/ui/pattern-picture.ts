import "server-only";
import { brand } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { getShape, hangs } from "./cases";

const [W, H] = [1200, 800];
const TONE = { up: "#19f58c", down: "#ff4a68", gold: "#ffc53d", line: "#c3b3ff", text: "#f7f3e8", soft: "#b6b1cc" };
const safe = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** Close to how wide a bold word of this size is drawn. */
const wide = (s: string, size: number) => s.length * size * 0.6;

export const pictureName = (slug: string, locale: Locale) => `${slug}${locale === "en" ? "" : `-${locale}`}.svg`;

/** One sentence that says what the drawing shows, from the names of its parts. */
export function pictureText(slug: string, name: string, locale: Locale): string {
  const parts = [...getShape(slug)!.parts].sort((a, b) => a.candle - b.candle).map((p) => p.label[locale].toLowerCase());
  return locale === "en" ? `${name}, in order: ${parts.join(", then ")}. Entry, stop and target are marked.` : `${name}, ek ke baad ek: ${parts.join(", phir ")}. Entry, stop aur target bhi dikhaye hain.`;
}

/** The labelled drawing of one pattern, as a picture people can find, save and share. */
export function patternPicture(slug: string, name: string, locale: Locale): string {
  const s = getShape(slug)!;
  const from = Math.max(0, s.patternCandles[0] - 6);
  const candles = s.candles.slice(from, s.signalCandle + 1);
  const { entry, stop, target } = s.levels;
  const prices = [...candles.flatMap((c) => [c.high, c.low]), entry, stop, target];
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  const [left, right, top, bottom] = [60, W - 300, 190, H - 150];
  const slot = (right - left) / candles.length;
  const x = (i: number) => left + (i - from + 0.5) * slot;
  const y = (p: number) => top + ((high - p) / (high - low)) * (bottom - top);
  const n = (v: number) => Math.round(v * 10) / 10;

  const paint = { up: "", down: "" };
  candles.forEach((c, i) => {
    const mid = x(i + from);
    const wick = Math.max(2, Math.min(7, slot * 0.14));
    const [a, b] = [y(Math.max(c.open, c.close)), y(Math.min(c.open, c.close))];
    paint[c.close >= c.open ? "up" : "down"] += `M${n(mid - wick / 2)} ${n(y(c.high))}h${n(wick)}V${n(y(c.low))}h-${n(wick)}zM${n(mid - slot * 0.35)} ${n(a)}h${n(slot * 0.7)}V${n(Math.max(b, a + 3))}h-${n(slot * 0.7)}z`;
  });
  const lines = s.lines.map((l) => `M${n(x(l.from[0]))} ${n(y(l.from[1]))}L${n(x(l.to[0]))} ${n(y(l.to[1]))}`).join("");

  const text = (tx: number, ty: number, words: string, tone: string, size = 27, anchor = "start") => `<text x="${n(tx)}" y="${n(ty)}" fill="${tone}" font-size="${size}" font-weight="700" text-anchor="${anchor}">${safe(words)}</text>`;
  const start = x(s.signalCandle) + slot * 0.5;
  // Prices close together would write over each other, so their words keep a distance.
  const levels = ([["Target", target, TONE.up], ["Entry", entry, TONE.gold], ["Stop", stop, TONE.down]] as const).map(([word, price, tone]) => ({ word, tone, at: y(price), words: y(price) })).sort((a, b) => a.at - b.at);
  levels.forEach((l, i) => i && (l.words = Math.max(l.words, levels[i - 1].words + 34)));

  // A name stands over a high or under a low, clear of the candles beside it and of the other names.
  const taken: number[][] = [];
  const names = s.parts.map((p) => {
    const words = p.label[locale];
    const half = wide(words, 27) / 2 + 8;
    const mid = Math.min(Math.max(x(p.candle), left + half - 40), right + 90 - half);
    const own = s.candles[p.candle];
    const under = hangs(s, p);
    const beside = candles.filter((_, k) => Math.abs(x(k + from) - mid) < half);
    let ty = under ? Math.max(y(own.low), ...beside.map((c) => y(c.low))) + 42 : Math.min(y(own.high), ...beside.map((c) => y(c.high))) - 22;
    while (taken.some(([a, b, t]) => mid - half < b && mid + half > a && Math.abs(t - ty) < 33)) ty += under ? 6 : -6;
    taken.push([mid - half, mid + half, ty]);
    const [edge, foot] = under ? [y(own.low) + 6, ty - 26] : [y(own.high) - 6, ty + 8];
    const thread = Math.abs(edge - foot) > 14 ? `<path d="M${n(x(p.candle))} ${n(edge)}V${n(foot)}" stroke="${TONE.soft}" stroke-width="2" stroke-dasharray="3 6"/>` : "";
    return thread + text(mid, ty, words, TONE.text, 27, "middle");
  });

  const note = locale === "en" ? "Example drawing, not real prices" : "Example drawing, asli prices nahi";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"><title>${safe(name)}</title><rect width="${W}" height="${H}" fill="#0d0a24"/>${text(left, 92, name, TONE.text, 56)}<path d="${paint.up}" fill="${TONE.up}"/><path d="${paint.down}" fill="${TONE.down}"/>${lines && `<path d="${lines}" stroke="${TONE.line}" stroke-width="4" fill="none"/>`}${levels.map((l) => `<path d="M${n(Math.max(start, ...taken.filter((t) => l.at > t[2] - 32 && l.at < t[2] + 14).map((t) => t[1] + 4)))} ${n(l.at)}H${W - 170}" stroke="${l.tone}" stroke-width="4"/>${text(W - 155, l.words + 9, l.word, l.tone)}`).join("")}${names.join("")}${text(left, H - 36, note, TONE.soft, 22)}${text(W - 60, H - 36, brand.name, TONE.soft, 22, "end")}</svg>`;
}
