import { Fragment } from "react";

/** A line of a headline. The part between two stars is set in the serif italic with the ember to gold gradient. */
export function Lit({ text }: { text: string }) {
  return text.split("*").map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>));
}
