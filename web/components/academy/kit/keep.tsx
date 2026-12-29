"use client";

import { useState } from "react";
import { brand } from "@/config/brand";

const [W, H] = [1080, 1350];

/** Drawn by hand, so the saved picture looks the same on every phone. */
async function picture(title: string, lines: string[], note: string, glow: string): Promise<Blob | null> {
  await document.fonts.ready;
  const c = document.createElement("canvas");
  [c.width, c.height] = [W, H];
  const pen = c.getContext("2d");
  if (!pen) return null;
  const display = getComputedStyle(document.querySelector(".keep-line") ?? document.body).fontFamily;
  pen.fillStyle = "#07080d";
  pen.fillRect(0, 0, W, H);
  pen.fillStyle = glow;
  pen.fillRect(0, 0, W, 6);
  const write = (text: string, x: number, y: number, size: number, width: number, ink: string) => {
    pen.fillStyle = ink;
    pen.font = `900 ${size}px ${display}`;
    if ("fontStretch" in pen) pen.fontStretch = "extra-condensed";
    let row = "";
    for (const word of text.split(" ")) {
      if (row && pen.measureText(`${row} ${word}`).width > width) {
        pen.fillText(row, x, y);
        y += size;
        row = word;
      } else row = row ? `${row} ${word}` : word;
    }
    pen.fillText(row, x, y);
    return y + size;
  };
  let y = write(title, 70, 160, 96, W - 140, "#f6f1e8") + 40;
  const size = lines.join("").length > 210 ? 54 : 62;
  lines.forEach((line, i) => {
    pen.fillStyle = "rgb(255 255 255 / 0.25)";
    pen.fillRect(70, y - size * 1.15, W - 140, 2);
    write(String(i + 1), 70, y, size * 1.15, 90, "#ffc53d");
    y = write(line, 170, y, size, W - 240, "#ece7dc") + 52;
  });
  pen.fillStyle = "#b4b7c1";
  pen.font = `700 34px ${display}`;
  pen.fillText(brand.name, 70, H - 92);
  pen.font = `500 27px ${display}`;
  pen.fillText(note, 70, H - 50);
  return new Promise((done) => c.toBlob(done, "image/png"));
}

export function SaveCard({ slug, title, lines, note, glow, words }: { slug: string; title: string; lines: string[]; note: string; glow: string; words: { save: string; saved: string } }) {
  const [said, setSaid] = useState("");
  const save = async () => {
    const blob = await picture(title, lines, note, glow);
    if (!blob) return;
    const file = new File([blob], `${slug}.png`, { type: "image/png" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    setSaid(words.saved);
  };
  return (
    <p className="mt-9 flex flex-wrap items-center gap-5">
      <button type="button" onClick={save} className="btn btn-solid">
        {words.save}
      </button>
      <span role="status">{said}</span>
    </p>
  );
}
