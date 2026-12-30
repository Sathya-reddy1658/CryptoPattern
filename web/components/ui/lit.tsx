import { Fragment } from "react";
import { litLines } from "@/lib/ui/lit-words";

/** A line whose part between two stars is set in the serif italic with the ember to gold gradient. */
export function Lit({ text }: { text: string }) {
  return text.split("*").map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>));
}

/** The words of a main heading, one of them lit. Goes inside an h1 or h2; the words themselves do not change. */
export function Title({ children }: { children: string }) {
  return <Lit text={litLines(children).join(" ")} />;
}
