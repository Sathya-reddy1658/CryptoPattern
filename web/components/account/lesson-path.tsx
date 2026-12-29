"use client";

import { useMemo, useState, type ReactNode } from "react";
import { GlowScene } from "./glow/glow-scene";

const loadPath = () => import("./glow/path").then((m) => m.default);

interface Props {
  done: boolean[];
  next: number;
  side: "left" | "right";
  heat?: number;
  run?: boolean;
  first: string;
  last: string;
  here: ReactNode;
  /** Names each line under the finger. */
  names?: string[];
}

/** Forty thin lines, one for each lesson, and a gold one where the person carries on. */
export function LessonPath({ done, next, side, heat, run, first, last, here, names }: Props) {
  const key = done.map((d) => (d ? 1 : 0)).join("");
  const input = useMemo(() => ({ done: [...key].map((c) => c === "1"), next, side, heat, run }), [key, next, side, heat, run]);
  const [touched, setTouched] = useState<string | null>(null);
  return (
    <GlowScene load={loadPath} input={input} max={50} className="glow-back" onPick={names && setTouched}>
      <span data-pin="first" className="num path-end">
        {first}
      </span>
      <span data-pin="last" className="num path-end">
        {last}
      </span>
      {next >= 0 && (
        <span data-pin="here" className="num path-here">
          {touched !== null && names ? names[+touched] : here}
        </span>
      )}
    </GlowScene>
  );
}
