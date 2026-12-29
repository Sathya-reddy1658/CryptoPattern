import { brand } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { makeKolam } from "@/lib/ui/kolam";
import { RISK } from "@/lib/ui/legal";
import { powderLine, powderOutline, powderRect } from "@/lib/ui/powder";
import type { TraderInfo } from "@/lib/ui/quiz";
import { seeded } from "@/lib/ui/random";

export const CARD_W = 1080;
export const CARD_H = 1920;
/** ASCI asks for at least one fifth of a static ad. */
const RISK_H = Math.ceil(CARD_H * 0.21);

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > width) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  return [...lines, line];
}

/** Instagram story card. It has no score, return or profit claim on purpose. */
export async function drawShareCard(canvas: HTMLCanvasElement, info: TraderInfo, locale: Locale) {
  const css = getComputedStyle(canvas);
  const color = (n: string) => css.getPropertyValue(n).trim();
  const family = getComputedStyle(document.body).fontFamily;
  await Promise.all([800, 600].map((w) => document.fonts.load(`${w} 60px ${family}`).catch(() => [])));
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const rice = color("--on-floor");
  const r = seeded(info.kolamSeed);
  const pad = 80;

  ctx.fillStyle = color("--floor");
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Kolam with four powder candles standing on its corners.
  const k = makeKolam(7, info.kolamSeed);
  const size = 800;
  ctx.save();
  ctx.translate((CARD_W - size) / 2, 190);
  ctx.scale(size / k.size, size / k.size);
  ctx.strokeStyle = rice;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.setLineDash([0.1, 3.2]);
  const powders = ["--floor-accent", "--floor-down", "--floor-up", "--floor-accent"].map(color);
  k.paths.forEach((p, i) => {
    const d = k.dots[i];
    const ring = Math.round((Math.abs(d.x - k.size / 2) + Math.abs(d.y - k.size / 2)) / 40);
    const path = new Path2D(p);
    ctx.fillStyle = powders[ring % powders.length];
    ctx.fill(path);
    ctx.stroke(path);
  });
  ctx.setLineDash([]);
  ctx.fillStyle = rice;
  k.dots.forEach((d) => {
    ctx.beginPath();
    ctx.arc(d.x, d.y, 4, 0, 7);
    ctx.fill();
  });
  ctx.restore();
  [
    [150, 330, 150, "--floor-up"],
    [930, 330, 190, "--floor-down"],
    [150, 830, 190, "--floor-down"],
    [930, 830, 150, "--floor-up"],
  ].forEach(([x, y, h, c]) => {
    const [cx, cy, ch] = [Number(x), Number(y), Number(h)];
    powderLine(ctx, cx, cy - ch / 2 - 45, cx, cy + ch / 2 + 45, 7, rice, r);
    powderRect(ctx, cx - 36, cy - ch / 2, 72, ch, color(String(c)), r);
    powderOutline(ctx, cx - 36, cy - ch / 2, 72, ch, 6, rice, r);
  });

  ctx.fillStyle = rice;
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 58px ${family}`;
  ctx.fillText(locale === "en" ? "What kind of trader are you?" : "Kaunsa trader hai tu?", pad, 140);

  ctx.fillStyle = color("--floor-accent");
  let sizePx = 160;
  do ctx.font = `800 ${(sizePx -= 4)}px ${family}`;
  while (ctx.measureText(info.name[locale]).width > CARD_W - pad * 2);
  ctx.fillText(info.name[locale], pad, 1185);
  ctx.fillStyle = rice;
  ctx.font = `600 56px ${family}`;
  wrap(ctx, info.line[locale], CARD_W - pad * 2).forEach((line, i) => ctx.fillText(line, pad, 1275 + i * 66));
  ctx.font = `800 48px ${family}`;
  ctx.fillText(brand.name, pad, CARD_H - RISK_H - 48);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, CARD_H - RISK_H, CARD_W, RISK_H);
  ctx.fillStyle = "#111111";
  let riskPx = 60;
  let lines: string[];
  do {
    ctx.font = `600 ${--riskPx}px ${family}`;
    lines = wrap(ctx, RISK[locale], CARD_W - pad * 2);
  } while (lines.length * riskPx * 1.22 > RISK_H - 70);
  const top = CARD_H - RISK_H + (RISK_H - lines.length * riskPx * 1.22) / 2 + riskPx;
  lines.forEach((line, i) => ctx.fillText(line, pad, top + i * riskPx * 1.22));
}
