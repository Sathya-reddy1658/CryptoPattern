import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";
import disclaimer from "@/content/disclaimer.json";
import type { SharePage } from "./share";

// Each folder is written out in full, so the build packs that folder and not the whole project.
/** Read on first use, so that an unknown address costs nothing. */
let files: { fonts: { name: string; data: Buffer; weight: 600 | 700 }[]; examples: string[] } | undefined;
const load = () => (files ??= {
  fonts: [
    { name: "Anek", data: readFileSync(join(process.cwd(), "lib", "seo", "fonts", "AnekLatin-Bold.ttf")), weight: 700 },
    { name: "Figtree", data: readFileSync(join(process.cwd(), "lib", "seo", "fonts", "Figtree-SemiBold.ttf")), weight: 600 },
  ],
  examples: readdirSync(join(process.cwd(), "study", "examples")).filter((f) => f.endsWith(".json")).sort(),
});

interface Candle { open: number; high: number; low: number; close: number }
interface Art { candles: Candle[]; lines: { from: [number, number]; to: [number, number] }[]; label: string }

/** A pattern shows the same model shape as its page. Every other page shows real candles from our own study. */
function artFor(page: SharePage): Art {
  const en = page.locale === "en";
  if (page.pattern) {
    const shape = JSON.parse(readFileSync(join(process.cwd(), "content", "shapes", `${page.pattern}.json`), "utf8"));
    const candles = shape.candles.map((k: { o: number; h: number; l: number; c: number }) => ({ open: k.o, high: k.h, low: k.l, close: k.c }));
    return { candles, lines: shape.lines, label: en ? "Clean model, not real prices" : "Saaf model, asli prices nahi" };
  }
  const { examples } = load();
  const file = JSON.parse(readFileSync(join(process.cwd(), "study", "examples", examples[(page.seed * 7) % examples.length]), "utf8"));
  const real = file.failed ?? file.worked;
  const coin = real.symbol === "BTCUSDT" ? "Bitcoin" : "Ethereum";
  const when = new Date(real.candles[0].openTime).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  return { candles: real.candles.slice(0, 64), lines: [], label: en ? `Real ${coin} candles, ${when}` : `Asli ${coin} candles, ${when}` };
}

const W = 1088, H = 190;

function Chart({ art }: { art: Art }) {
  const low = Math.min(...art.candles.map((c) => c.low));
  const high = Math.max(...art.candles.map((c) => c.high));
  const slot = W / art.candles.length;
  const width = Math.min(slot * 0.66, 34);
  const y = (p: number) => 4 + ((high - p) / (high - low)) * (H - 8);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      {art.candles.map((c, i) => {
        const x = (i + 0.5) * slot;
        const colour = c.close >= c.open ? "#19f58c" : "#ff4a68";
        return (
          <g key={i} fill={colour}>
            <rect x={x - 1.5} y={y(c.high)} width={3} height={y(c.low) - y(c.high)} />
            <rect x={x - width / 2} y={y(Math.max(c.open, c.close))} width={width} height={Math.max(3, Math.abs(y(c.open) - y(c.close)))} />
          </g>
        );
      })}
      {art.lines.map((l, i) => (
        <line key={i} x1={(l.from[0] + 0.5) * slot} y1={y(l.from[1])} x2={(l.to[0] + 0.5) * slot} y2={y(l.to[1])} stroke="#ffc53d" strokeWidth={4} />
      ))}
    </svg>
  );
}

/** The picture people see when a link is shared. No win rate, no profit and no signal prices, ever. */
export function drawShareImage(page: SharePage): ImageResponse {
  const art = artFor(page);
  const size = page.title.length <= 30 ? 84 : page.title.length <= 48 ? 70 : 58;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#05060a", color: "#f7f4ec", fontFamily: "Figtree" }}>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, padding: "40px 56px 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", fontFamily: "Anek", fontSize: 38 }}>
              <svg width={22} height={56} viewBox="0 0 28 72">
                <defs><linearGradient id="f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff6b1a" /><stop offset="1" stopColor="#ffc53d" /></linearGradient></defs>
                <rect x="12.4" y="0" width="3.2" height="72" fill="#ffc53d" />
                <path d="M2 26 14 14l12 12v32H2z" fill="url(#f)" />
              </svg>
              <span style={{ marginLeft: 18 }}>{brand.name}</span>
            </div>
            <span style={{ fontSize: 28, color: "#ffc53d" }}>{page.kicker}</span>
          </div>
          <div style={{ display: "flex", flexGrow: 1, alignItems: "center", fontFamily: "Anek", fontSize: size, lineHeight: 1.04, letterSpacing: "-0.012em", maxWidth: 1060 }}>{page.title}</div>
          <Chart art={art} />
          <div style={{ display: "flex", justifyContent: "flex-end", fontSize: 20, color: "#a9a69c", padding: "6px 0 12px" }}>{art.label}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", background: "#11131b", padding: "14px 56px 16px", fontSize: 25, lineHeight: 1.3 }}>
          <span>{`${disclaimer.short}.`}</span>
          <span style={{ color: "#a9a69c" }}>{page.locale === "en" ? "18+ only. For education, not financial advice." : "Sirf 18+ ke liye. Seekhne ke liye hai, financial advice nahi."}</span>
        </div>
      </div>
    ),
    // One day, not Next.js's default of forever: a title can change.
    { width: 1200, height: 630, fonts: load().fonts, headers: { "Cache-Control": "public, max-age=86400", "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'" } },
  );
}
