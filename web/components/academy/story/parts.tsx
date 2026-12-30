import { Title } from "@/components/ui/lit";
import Link from "next/link";
import type { ReactNode } from "react";
import { Mdx } from "@/components/content/mdx";
import type { Section } from "@/lib/ui/sections";
import { SaveCard } from "../kit/keep";
import "../kit/kit.css";
import "./story.css";

/** What a lesson gives to its story. */
export interface StoryProps {
  name: string;
  title: ReactNode;
  intro: string;
  parts: Section[];
}
/** What a story gives back to the lesson page. */
export interface Story {
  body: ReactNode;
  /** Headline over the one sentence to keep. */
  keep: string;
  /** Picture beside the task. */
  task: ReactNode;
  /** The next problem, already on the screen. */
  next: { art: ReactNode; lines: string[]; big: string; ask: string; go: string };
}

/** Styles of the scenes a lesson uses. React puts them into the head once. */
export const Look = ({ name, css }: { name: string; css: string }) => (
  <style href={`story-${name}`} precedence="story">
    {css.replace(/\s+/g, " ")}
  </style>
);

/** The complete words of a part, folded under its scene. */
export function Words({ label, name, children }: { label: string; name?: string; children: ReactNode }) {
  return (
    <details className="part-words">
      <summary className="shell">
        {label}
        {name && <span className="sr-only">: {name}</span>}
      </summary>
      <div className="shell">{children}</div>
    </details>
  );
}

/** One part of the lesson: its heading, what to do, the scene, and all its words below. */
export function Scene({ part, words, set, className = "", children }: { part: Section; words: string; set?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`scene ${className}`}>
      <div className="scene-head shell">
        <h2 id={part.id}>
          <Title>{part.heading}</Title>
        </h2>
        {set && <p>{set}</p>}
      </div>
      {children}
      <Words label={words} name={part.heading}>
        <Mdx source={part.md} designed />
      </Words>
    </section>
  );
}

/** The title of the lesson, after the opening moment. Beside it stands what that moment did to the account. */
export function Receipt({ title, slip, children }: { title: ReactNode; slip: [string, string?][]; children?: ReactNode }) {
  return (
    <section className="scene receipt" id="what">
      <div className="shell">
        {title}
        <Slip rows={slip} />
      </div>
      {children}
    </section>
  );
}

export const Slip = ({ rows }: { rows: [string, string?][] }) => (
  <div className="receipt-slip">
    {rows.map(([text, sum]) => (
      <p key={text}>
        {text} {sum && <b className="num">{sum}</b>}
      </p>
    ))}
  </div>
);

export const Answer = ({ line, slip }: { line: string; slip: [string, string?][] }) => (
  <section className="answer">
    <div className="shell">
      <p className="answer-line">{line}</p>
      <Slip rows={slip} />
    </div>
  </section>
);

/** A whole story: opening, title, one scene per part, and the answer to the opening's question. */
export function Told({ look, words, title, intro, parts, open, slip, scenes, answer }: Pick<StoryProps, "title" | "intro" | "parts"> & { look: [name: string, css: string]; words: { words: string; wordsFirst: string }; open: ReactNode; slip: [string, string?][]; scenes: { set: string; art: ReactNode }[]; answer: { line: string; slip: [string, string?][] } }) {
  return (
    <>
      <Look name={look[0]} css={look[1]} />
      {open}
      <Receipt title={title} slip={slip}>
        <Words label={words.wordsFirst}>
          <Mdx source={intro} designed />
        </Words>
      </Receipt>
      {parts.map((part, i) => (
        <Scene key={part.id} part={part} words={words.words} set={scenes[i]?.set}>
          {scenes[i] && <div className="shell">{scenes[i].art}</div>}
        </Scene>
      ))}
      <Answer {...answer} />
    </>
  );
}

/** One sentence to keep. The two others stay smaller, and all three go into the picture. */
export function KeepOne({ head, slug, title, lines, note, glow, save }: { head: string; slug: string; title: string; lines: string[]; note: string; glow: string; save: { save: string; saved: string } }) {
  return (
    <section aria-labelledby="keep" className="keep-one">
      <div className="shell">
        <h2 id="keep">{head}</h2>
        <p className="keep-first keep-line">{lines[0]}</p>
        <ul>
          {lines.slice(1).map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <SaveCard slug={slug} title={title} lines={lines} note={note} glow={glow} words={save} />
      </div>
    </section>
  );
}

/** The next problem, already on the screen, and the way to it. */
export function Cliff({ w, eyebrow, title, to, children }: { w: Story["next"]; eyebrow: string; title: string; to: string; children?: ReactNode }) {
  return (
    <section className="cliff">
      {w.art}
      <div className="shell">
        <p className="cliff-set">
          {w.lines.map((l) => (
            <span key={l}>{l} </span>
          ))}
          <b>{w.big}</b> <em>{w.ask}</em>
        </p>
        <p className="cliff-next">{eyebrow}</p>
        <h2>
          <Link href={to}>
            <Title>{title}</Title>
          </Link>
        </h2>
        {children}
        <span aria-hidden className="btn btn-solid cliff-go">
          {w.go} →
        </span>
      </div>
    </section>
  );
}
