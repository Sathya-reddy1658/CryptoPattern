import { evaluate } from "@mdx-js/mdx";
import type { ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import { slugify } from "@/lib/ui/sections";

const textOf = (node: ReactNode): string => (typeof node === "string" || typeof node === "number" ? String(node) : Array.isArray(node) ? node.map(textOf).join("") : node && typeof node === "object" && "props" in node ? textOf((node.props as { children?: ReactNode }).children) : "");

const components = {
  h2: ({ children }: { children?: ReactNode }) => <h2 id={slugify(textOf(children))}>{children}</h2>,
  h3: ({ children }: { children?: ReactNode }) => <h3 id={slugify(textOf(children))}>{children}</h3>,
  table: ({ children }: { children?: ReactNode }) => (
    // Wide tables scroll inside their own box, also by keyboard.
    <div className="table-wrap" tabIndex={0} role="group">
      <table>{children}</table>
    </div>
  ),
};

/** Renders Markdown from the repo on the server. None of it reaches the phone as code. */
export async function Mdx({ source, className = "" }: { source: string; className?: string }) {
  "use cache";
  const { default: Content } = await evaluate(source, { ...runtime, remarkPlugins: [remarkGfm] });
  return (
    <div className={`prose ${className}`}>
      <Content components={components} />
    </div>
  );
}
