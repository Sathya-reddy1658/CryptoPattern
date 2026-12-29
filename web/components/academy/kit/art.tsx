"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Art as ArtData } from "@/lib/ui/board-types";

export interface ArtProps<K extends ArtData["kit"]> {
  d: Extract<ArtData, { kit: K }>;
  /** -1 before the panel is on the screen, then 0, 1, 2 with the captions. */
  beat: number;
  /** What the picture shows, in words. */
  alt: string;
}

/** Each picture is its own file, so a lesson loads only the ones it uses. */
const KIT: { [K in ArtData["kit"]]: ComponentType<ArtProps<K>> } = {
  field: dynamic(() => import("./field")),
  ledger: dynamic(() => import("./ledger")),
  queue: dynamic(() => import("./queue")),
  book: dynamic(() => import("./book")),
  stacks: dynamic(() => import("./stacks")),
  chart: dynamic(() => import("./chart")),
  candle: dynamic(() => import("./candle")),
  swipe: dynamic(() => import("./swipe")),
  wall: dynamic(() => import("./wall")),
  count: dynamic(() => import("./count")),
  scale: dynamic(() => import("./scale")),
  road: dynamic(() => import("./road")),
  clock: dynamic(() => import("./clock")),
  bins: dynamic(() => import("./bins")),
  phone: dynamic(() => import("./phone")),
  sheet: dynamic(() => import("./sheet")),
  machine: dynamic(() => import("./machine")),
  tether: dynamic(() => import("./tether")),
  toss: dynamic(() => import("./toss")),
  climb: dynamic(() => import("./climb")),
};

export function Art({ d, beat, alt }: { d: ArtData; beat: number; alt: string }) {
  const Kit = KIT[d.kit] as ComponentType<{ d: ArtData; beat: number; alt: string }>;
  return <Kit d={d} beat={beat} alt={alt} />;
}
