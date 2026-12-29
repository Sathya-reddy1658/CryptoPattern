"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { brand } from "@/config/brand";
import { fill } from "@/lib/ui/fill";
import { motionAllowed } from "@/lib/ui/motion";

export interface LevelCardWords {
  title: string;
  share: string;
  note: string;
  saved: string;
}

/** Drawn by hand so the shared picture looks the same on every phone. */
async function picture(level: number, line: string, note: string): Promise<Blob | null> {
  await document.fonts.ready;
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1350;
  const pen = c.getContext("2d");
  if (!pen) return null;
  const face = getComputedStyle(document.querySelector(".display") ?? document.body).fontFamily;
  const sky = pen.createLinearGradient(0, 0, 0, 1350);
  sky.addColorStop(0, "#0b0d14");
  sky.addColorStop(0.75, "#4a1a0c");
  sky.addColorStop(1, "#ff7d2a");
  pen.fillStyle = sky;
  pen.fillRect(0, 0, 1080, 1350);
  for (let i = 0; i < 8; i++) {
    const tall = 170 + i * 72;
    pen.fillStyle = i < level ? "#ffc53d" : "rgb(255 197 61 / 0.18)";
    pen.fillRect(90 + i * 115, 1180 - tall, 82, tall);
    pen.fillRect(128 + i * 115, 1140 - tall, 6, tall + 80);
  }
  pen.fillStyle = "#f6f1e8";
  pen.font = `750 92px ${face}`;
  let y = 190;
  let row = "";
  for (const word of line.split(" ")) {
    if (pen.measureText(`${row} ${word}`).width > 900 && row) {
      pen.fillText(row, 90, y);
      y += 98;
      row = word;
    } else row = row ? `${row} ${word}` : word;
  }
  pen.fillText(row, 90, y);
  pen.font = `600 34px ${face}`;
  pen.fillText(brand.name, 90, 1270);
  pen.font = `500 28px ${face}`;
  pen.fillText(note, 90, 1312);
  return new Promise((done) => c.toBlob(done, "image/png"));
}

export function LevelCard({ level, title, words }: { level: number; title: string; words: LevelCardWords }) {
  const card = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState("");
  const line = fill(words.title, { n: level, title });
  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (!motionAllowed() || !card.current) return;
    const b = card.current.getBoundingClientRect();
    card.current.style.setProperty("--rx", `${(0.5 - (e.clientY - b.top) / b.height) * 16}deg`);
    card.current.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * 20}deg`);
  };
  const share = async () => {
    const blob = await picture(level, line, words.note);
    if (!blob) return;
    const file = new File([blob], `level-${level}.png`, { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], text: line });
    } catch {
      // Closed the share sheet: nothing to do.
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    setSaid(words.saved);
  };
  return (
    <div className="my-8 flex flex-wrap items-center gap-8">
      <div ref={card} onPointerMove={tilt} className="level-card">
        <p className="display text-3xl">{line}</p>
        <div aria-hidden className="mt-auto flex h-32 items-end gap-2">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className={`flex-1 ${i < level ? "bg-gold" : "bg-gold/20"}`} style={{ height: `${30 + i * 10}%`, "--i": i } as CSSProperties} />
          ))}
        </div>
      </div>
      <div className="max-w-[34ch]">
        <p className="text-muted">{words.note}</p>
        <button type="button" onClick={share} className="btn btn-solid mt-4">
          {words.share}
        </button>
        <p role="status" className="mt-2">
          {said}
        </p>
      </div>
    </div>
  );
}
