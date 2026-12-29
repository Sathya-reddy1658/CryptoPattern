"use client";

import { useState } from "react";
import type { Locale } from "@/lib/contracts";

function youtubeId(url: string): string | null {
  return /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(url)?.[1] ?? null;
}

/** Nothing loads from YouTube until the learner taps play, to save their data. */
export function LessonVideo({ url, title, locale }: { url?: string; title: string; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const id = url ? youtubeId(url) : null;
  const en = locale === "en";
  if (!id) {
    return (
      <div className="grid aspect-video place-items-center border-2 border-dashed border-rule p-6 text-center">
        <p className="max-w-[28ch] text-lg font-semibold">{en ? "The video for this lesson is not ready yet. The notes are below." : "Is lesson ka video abhi ready nahi hai. Notes neeche hain."}</p>
      </div>
    );
  }
  return open ? (
    <iframe
      className="aspect-video w-full rounded-md"
      src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
      title={title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
    />
  ) : (
    <button type="button" onClick={() => setOpen(true)} className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-raise p-6">
      <span className="grid size-20 place-items-center rounded-full bg-gold text-black">
        <svg viewBox="0 0 24 24" className="size-9" fill="currentColor" aria-hidden>
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
      <span className="text-xl font-bold">{en ? "Play video" : "Video chalao"}</span>
      <span className="text-base text-muted">{en ? "Loads from YouTube and uses mobile data" : "YouTube se load hoga, mobile data lagega"}</span>
    </button>
  );
}
