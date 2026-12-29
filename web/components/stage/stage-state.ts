/** Shared between the page (which knows the scroll) and the 3D stage (which draws it). Read every frame, so not React state. */
export const LABELS = ["entry", "stop", "tp1", "tp2", "tp3"] as const;
export type Label = (typeof LABELS)[number];

/** Names pinned to parts of the pattern. */
export const PARTS = ["pole", "flag", "breakout"] as const;
export type Part = (typeof PARTS)[number];

export const stage = {
  /** 0 at the top of the page, 1 when the hero has scrolled away. */
  hero: 0,
  /** Position in the scroll story, already smoothed. */
  story: 0,
  /** True while the story, not the hero, is on screen. */
  inStory: false,
  /** 0 when the story starts to come into view, 1 when it fills the screen. */
  enter: 0,
  /** 0 until the last section comes into view, 1 when the sun is up behind it. */
  dawn: 0,
  /** Cursor or phone tilt, from -1 to 1. */
  aim: { x: 0, y: 0 },
  /** 1 while a cursor or finger is over the page, easing to 0 after it leaves. */
  touch: 0,
  /** Goes up by one on every tap or click. */
  taps: 0,
  /** Price tags in the page that follow the beams. */
  labels: {} as Partial<Record<Label, HTMLElement | null>>,
  parts: {} as Partial<Record<Part, HTMLElement | null>>,
  /** Words for the stop tag, in the page language. */
  stopText: { start: "", moved: "", hit: "" },
};
