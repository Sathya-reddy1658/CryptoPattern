import { evaluate } from "@mdx-js/mdx";
import Link from "next/link";
import type { ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import { getDoc } from "@/lib/ui/content";
import { slugify } from "@/lib/ui/sections";
import { Term } from "./term";

const textOf = (node: ReactNode): string => (typeof node === "string" || typeof node === "number" ? String(node) : Array.isArray(node) ? node.map(textOf).join("") : node && typeof node === "object" && "props" in node ? textOf((node.props as { children?: ReactNode }).children) : "");

const components = {
  h2: ({ children }: { children?: ReactNode }) => <h2 id={slugify(textOf(children))}>{children}</h2>,
  h3: ({ children }: { children?: ReactNode }) => <h3 id={slugify(textOf(children))}>{children}</h3>,
  a: ({ href = "", children }: { href?: string; children?: ReactNode }) => {
    const word = /^(\/hinglish)?\/academy\/glossary\/([\w-]+)$/.exec(href);
    const doc = word && getDoc("glossary", word[1] ? "hinglish" : "en", word[2]);
    if (doc)
      return (
        <Term href={href} meaning={doc.meta.description} more={word[1] ? "Poora matlab padho" : "Read the full meaning"}>
          {children}
        </Term>
      );
    return href.startsWith("/") ? <Link href={href}>{children}</Link> : <a href={href}>{children}</a>;
  },
  table: ({ children }: { children?: ReactNode }) => (
    // Wide tables scroll inside their own box, also by keyboard.
    <div className="table-wrap" tabIndex={0} role="group">
      <table>{children}</table>
    </div>
  ),
};

/** Turns Markdown into elements on the server, without caching. */
export async function render(source: string) {
  const { default: Content } = await evaluate(source, { ...runtime, remarkPlugins: [remarkGfm] });
  return <Content components={components} />;
}

/** Renders Markdown from the repo on the server. None of it reaches the phone as code. */
export async function Mdx({ source, className = "" }: { source: string; className?: string }) {
  "use cache";
  return <div className={`prose ${className}`}>{await render(source)}</div>;
}
