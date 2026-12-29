import type { ReactNode } from "react";
import type { Board } from "@/lib/ui/board-types";
import { Mdx } from "@/components/content/mdx";
import type { Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import type { Section } from "@/lib/ui/sections";
import { HookArt, PanelView } from "./kit/panel";
import { SaveCard } from "./kit/keep";
import "./kit/kit.css";

export const boardWords = {
  en: {
    step: "Picture {n} of {all}",
    try: "Your turn",
    mistake: "The mistake people make",
    words: "Read this part in words",
    start: "Start",
    next: "Next",
    keep: "Keep this",
    save: "Save as a picture",
    saved: "Saved as a picture.",
    track: "Parts of this lesson",
  },
  hinglish: {
    step: "Picture {n} / {all}",
    try: "Ab tumhari baari",
    mistake: "Sabse aam galti",
    words: "Yeh hissa shabdon mein padho",
    start: "Shuru",
    next: "Agla",
    keep: "Yeh yaad rakho",
    save: "Photo bana ke rakho",
    saved: "Photo save ho gayi.",
    track: "Is lesson ke hisse",
  },
} as const;

/** The opening: one striking picture beside the title, the promise and the first lines. */
export function BoardHook({ hook, name, title, lead, className = "", children }: { hook: Board["hook"]; /** Short name of the picture. */ name: string; title: ReactNode; lead?: string; className?: string; children?: ReactNode }) {
  return (
    <header className={`hook ${className}`} data-flood={hook.flood ?? "night"} id="top">
      <div className="panel-pin shell">
        <div className="hook-title">{title}</div>
        <HookArt art={hook.art} name={name} alt={hook.alt} hand={hook.hand} tag={hook.tag} />
        {lead && <Mdx source={lead} className="hook-lead" />}
        {children}
      </div>
    </header>
  );
}

/** The lesson as pictures. Every part keeps its own heading and its complete words, folded under its picture. */
export function BoardParts({ board, parts, locale }: { board: Board; parts: Section[]; locale: Locale }) {
  const w = boardWords[locale];
  const order = board.panels.map((p) => p.part);
  return parts.map((s, i) => {
    const panels = board.panels.filter((p) => p.part === i);
    const words = <Mdx source={s.md} designed />;
    if (!panels.length)
      return (
        <section key={s.id} className="part-alone">
          <details open className="part-words">
            <summary className="shell">
              <h2 id={s.id}>{s.heading}</h2>
            </summary>
            <div className="shell">{words}</div>
          </details>
        </section>
      );
    return panels.map((p, k) => (
      <PanelView
        key={`${s.id}-${k}`}
        art={p.art}
        name={s.heading}
        alt={p.alt}
        beats={p.beats}
        flood={p.flood}
        side={p.words ?? "left"}
        kind={p.kind}
        eyebrow={p.kind === "try" ? w.try : p.kind === "mistake" ? w.mistake : fill(w.step, { n: order.indexOf(i) + k + 1, all: order.length })}
        title={
          k === 0 ? (
            <h2 id={s.id} className="panel-title">
              {s.heading}
            </h2>
          ) : (
            <p aria-hidden className="panel-title">
              {s.heading}
            </p>
          )
        }
        term={p.term}
        hand={p.hand}
        tag={p.tag}
      >
        {k === panels.length - 1 && (
          <details className="part-words">
            <summary className="shell">
              {w.words}
              <span className="sr-only">: {s.heading}</span>
            </summary>
            <div className="shell">{words}</div>
          </details>
        )}
      </PanelView>
    ));
  });
}

/** Three lines, large enough to be a poster, and a picture to keep. */
export function Keepsake({ slug, title, lines, note, glow, locale }: { slug: string; title: string; lines: string[]; note: string; glow: string; locale: Locale }) {
  const w = boardWords[locale];
  return (
    <section aria-labelledby="keep" className="keepsake">
      <div className="shell">
        <h2 id="keep" className="panel-title">
          {w.keep}
        </h2>
        <ol>
          {lines.map((line, i) => (
            <li key={line}>
              <span aria-hidden className="keep-number num">
                {i + 1}
              </span>
              <p className="keep-line">{line}</p>
            </li>
          ))}
        </ol>
        <SaveCard slug={slug} title={title} lines={lines} note={note} glow={glow} words={w} />
      </div>
    </section>
  );
}
