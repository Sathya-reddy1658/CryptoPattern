/**
 * The example trade behind the hero terminal and the scroll story.
 * Invented prices, always shown with an "Example" label.
 *
 * `storyAt(p)` turns a scroll position into the whole scene. It keeps no memory,
 * so scrolling back plays the story in reverse exactly.
 */
import { seeded } from "./random";

export interface Bar {
  open: number;
  high: number;
  low: number;
  close: number;
}

export const LEVELS = { entry: 9.4, stop: 7, tp1: 11.8, tp2: 14.2, tp3: 17.8 } as const;
export type Level = keyof typeof LEVELS;

const rand = seeded(20270101);
const bar = (open: number, close: number, wick = 0.55): Bar => ({
  open,
  close,
  high: Math.max(open, close) + 0.08 + rand() * wick,
  low: Math.min(open, close) - 0.08 - rand() * wick,
});
/** Bars through the given closes. */
const walk = (from: number, closes: number[], wick?: number) => closes.map((c, i) => bar(i ? closes[i - 1] : from, c, wick));

const quiet = walk(0.6, [0.2, 0.9, 0.4, -0.3, 0.5, 0.1]);
const pole = walk(0.1, [1.4, 2.5, 4.2, 5.1, 6.6, 7.9, 9.1], 0.35);
const flag = walk(9.1, [8.5, 8.8, 8.2, 8.55, 7.95, 8.3, 7.7, 8.05, 7.6], 0.3);

/** Everything known before the trade: quiet market, flagpole, flag. */
export const setup: Bar[] = [...quiet, ...pole, ...flag];
export const POLE_AT = quiet.length;
export const FLAG_AT = quiet.length + pole.length;
export const breakout: Bar = { open: 7.6, close: 9.9, high: 10.15, low: 7.45 };
/** Closes above TP1 on the 5th bar, TP2 on the 10th, TP3 on the 15th. */
export const winning = walk(9.9, [10.6, 10.2, 11, 11.4, 12.1, 11.7, 12.5, 13.1, 12.8, 14.5, 14.0, 15.2, 16.4, 16.0, 18.1], 0.12);
/** The same setup, failing. Touches the stop on the 5th bar. */
export const losing = walk(9.9, [10.4, 9.7, 8.8, 7.9, 6.8], 0.15);

export const HITS = { tp1: 5, tp2: 10, tp3: 15 } as const;
/** World x of a bar. The breakout bar sits at 0. */
export const barX = (index: number) => index - setup.length;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** 0 before a, 1 after b, straight in between. */
export const ramp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Scroll positions where each of the ten captions begins, in the order of `scene4Story.beats`. */
export const BEATS = [0.045, 0.115, 0.195, 0.3, 0.475, 0.595, 0.69, 0.755, 0.865, 0.93] as const;

export interface StoryState {
  /** 0: loose particles. 1: particles sit on the candles. */
  gather: number;
  /** Solid candles growing out of the particles. */
  solid: number;
  /** Flag lines drawing themselves. */
  lines: number;
  /** The breakout bar forming. */
  breakout: number;
  /** Entry, stop and target beams shooting out. */
  beams: number;
  /** How many winning and losing bars have formed, with a fraction for the one forming now. */
  win: number;
  lose: number;
  stop: number;
  rewind: number;
  /** The stop being hit, at the end of the losing version. */
  struck: number;
  collapse: number;
}

export function storyAt(p: number): StoryState {
  const back = smooth(ramp(p, 0.757, 0.815));
  const climb = 5 * smooth(ramp(p, 0.42, 0.49)) + 5 * smooth(ramp(p, 0.55, 0.61)) + 5 * smooth(ramp(p, 0.645, 0.7));
  const toEntry = smooth(ramp(p, 0.495, 0.535)) * (1 - ramp(p, 0.79, 0.812));
  const toFirstTarget = smooth(ramp(p, 0.612, 0.64)) * (1 - ramp(p, 0.76, 0.785));
  return {
    gather: ramp(p, 0.06, 0.16),
    solid: ramp(p, 0.12, 0.19),
    lines: ramp(p, 0.2, 0.28),
    breakout: smooth(ramp(p, 0.3, 0.345)),
    beams: ramp(p, 0.345, 0.4),
    win: climb * (1 - back),
    lose: 5 * ramp(p, 0.82, 0.88),
    stop: mix(mix(LEVELS.stop, LEVELS.entry, toEntry), LEVELS.tp1, toFirstTarget),
    rewind: Math.sin(Math.PI * ramp(p, 0.752, 0.82)),
    struck: ramp(p, 0.872, 0.91),
    collapse: ramp(p, 0.935, 0.995),
  };
}

/** The price at the tip of the chart. */
export function tipOf(s: StoryState): { x: number; y: number } {
  const [bars, head] = s.lose > 0 ? [losing, s.lose] : [winning, s.win];
  if (head <= 0) return { x: 0, y: mix(breakout.open, breakout.close, s.breakout) };
  const i = Math.min(bars.length - 1, Math.ceil(head) - 1);
  return { x: i + 1, y: mix(bars[i].open, bars[i].close, clamp01(head - i)) };
}

/** A camera position: where it looks, how much it sees, and from which angle. */
interface Shot {
  at: number;
  /** Centre and visible width in world units, for wide and tall screens. */
  wide: [x: number, y: number, width: number];
  tall: [x: number, y: number, width: number];
  yaw: number;
  pitch: number;
}
const shots: Shot[] = [
  { at: 0, wide: [-6, 6, 34], tall: [-6, 6, 20], yaw: 0.75, pitch: 0.2 },
  { at: 0.12, wide: [-9, 5, 36], tall: [-9, 5, 24], yaw: 0.4, pitch: 0.12 },
  { at: 0.21, wide: [-9, 5.5, 34], tall: [-8, 5.4, 20], yaw: -0.3, pitch: 0.06 },
  { at: 0.29, wide: [-7, 6.2, 27], tall: [-7.4, 6.6, 17], yaw: -0.12, pitch: 0.02 },
  { at: 0.345, wide: [0.4, 9, 6.5], tall: [0.2, 9, 5.5], yaw: -0.85, pitch: -0.12 },
  { at: 0.4, wide: [3, 12, 28], tall: [1.2, 11.6, 11.5], yaw: -0.35, pitch: 0.05 },
  { at: 0.5, wide: [4, 12, 26], tall: [5, 11.8, 10.5], yaw: -0.15, pitch: 0.03 },
  { at: 0.55, wide: [5, 12, 25], tall: [6, 11.8, 10.5], yaw: 0.08, pitch: 0 },
  { at: 0.61, wide: [6.5, 12.4, 26], tall: [10.5, 12.6, 11.5], yaw: 0.25, pitch: -0.04 },
  { at: 0.7, wide: [8, 12.8, 29], tall: [14, 13, 13.5], yaw: 0.42, pitch: -0.08 },
  { at: 0.82, wide: [3, 11.6, 27], tall: [2.4, 11.4, 11.5], yaw: -0.2, pitch: 0.05 },
  { at: 0.88, wide: [3, 9.8, 21], tall: [4, 10.4, 10], yaw: -0.42, pitch: 0.12 },
  { at: 0.93, wide: [3, 9.8, 22], tall: [4, 10.4, 10.5], yaw: -0.3, pitch: 0.08 },
  { at: 1, wide: [2, 10, 90], tall: [2, 10, 60], yaw: 0, pitch: 0 },
];

export function shotAt(p: number, tall: boolean) {
  let i = 0;
  while (i < shots.length - 2 && p > shots[i + 1].at) i++;
  const [a, b] = [shots[i], shots[i + 1]];
  const t = smooth(ramp(p, a.at, b.at));
  const [from, to] = tall ? [a.tall, b.tall] : [a.wide, b.wide];
  return {
    x: mix(from[0], to[0], t),
    y: mix(from[1], to[1], t),
    width: mix(from[2], to[2], t),
    yaw: mix(a.yaw, b.yaw, t),
    pitch: mix(a.pitch, b.pitch, t),
  };
}

/** Example prices for the terminal and card. */
export const priceOf = (y: number) => 60_000 + (y - LEVELS.entry) * 500;
export const priceText = (y: number) => Math.round(priceOf(y)).toLocaleString("en-IN");
