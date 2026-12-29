import type { ChartData } from "@/components/chart/live-chart";

export type Ink = "up" | "down" | "gold" | "room" | "plain" | "grey";
/** One slider. `min` to `max` in steps of `step`; the picture starts at `start`. */
export interface Grip {
  label: string;
  min: number;
  max: number;
  step?: number;
  start: number;
  /** Written around the number: "₹{n}", "{n}%", "{n}x". */
  show: string;
}

/**
 * Every infographic of the kit. A lesson picks the one that explains its idea best.
 * Lists with one entry per beat are read with the last entry held, so a short list is fine.
 */
export type Art =
  /** One whole thing as thousands of squares, and how few of them are yours. */
  | { kit: "field"; cols: number; rows: number; /** Value of one square. */ cell: number; grip: Grip; words: { whole: string; yours: string } }
  /** The same list on many computers. A line writes itself in, then a name on it changes. */
  | { kit: "ledger"; head: [string, string]; rows: [string, string][]; mine: [string, string]; other: string; note: string }
  /** Buyers and sellers face each other until two agree. */
  | { kit: "queue"; buyers: number[]; sellers: number[]; deal: number; words: { buyers: string; sellers: string; gap: string; last: string; next: string } }
  /** An order eats the cheapest sellers first, and the price moves. */
  | { kit: "book"; rows: { price: number; coins: number }[]; grip: Grip; words: { last: string; pay: string; each: string; left: string } }
  /** Piles of rupees that grow and shrink, one value per beat. With a grip, `sum` works out the values. */
  | { kit: "stacks"; top: number; stacks: { name: string; ink: Ink; at: number[]; note?: string[] }[]; grip?: Grip; sum?: "fall" }
  /** Candles that arrive beat by beat, with zones, levels and marks that belong to a beat. */
  | { kit: "chart"; chart: ChartData; upto: number[]; showAt?: { levels?: number[]; zones?: number[]; marks?: number[]; lines?: number[] } }
  /** One candle: four prices taken apart, or built by moving the price with a finger. */
  | { kit: "candle"; open: number; high: number; low: number; close: number; /** People move the price themselves. */ build?: boolean; money: string; words: Record<"open" | "high" | "low" | "close" | "green" | "red" | "drag" | /** Says that the line beside the candle is only one way it could have gone. */ "path", string> }
  /** Two charts on top of each other with a line to pull between them. */
  | { kit: "swipe"; left: { name: string; chart: ChartData }; right: { name: string; chart: ChartData }; drag: string }
  /** The price, and the line where your money is gone. More leverage pulls the line up. */
  | { kit: "wall"; price: number; grip: Grip; words: { price: string; wall: string; gap: string } }
  /** Every case or day as one square. With more than one set, buttons switch between them. */
  | { kit: "count"; total: number; unit: string; sets: { name: string; parts: { n: number; ink: Ink; word: string }[] }[]; chance?: { at: number; word: string } }
  /** Two sizes side by side: the wider the stop, the smaller the trade. The loss never changes. */
  | { kit: "scale"; risk: number; costs: number; grip: Grip; words: { trade: string; loss: string } }
  /** A road with stops. One stop per beat. It can end in a fork with different endings. */
  | { kit: "road"; stops: { name: string; say?: string; ink?: Ink }[]; ends?: { name: string; value: string; ink: Ink }[] }
  /** A 24-hour clock in India time. Slices grow with their share; marks light up. */
  | { kit: "clock"; slices?: { from: number; to: number; share?: number; name: string; ink?: Ink }[]; marks?: { at: number; name?: string }[]; words: { now: string; india: string } }
  /** Things fall into the box they belong to, a few per beat. */
  | { kit: "bins"; bins: { name: string; ink: Ink; say?: string }[]; items: { name: string; bin: number; beat: number }[] }
  /** A phone full of messages. Tap one to see what gives it away. */
  | { kit: "phone"; from: string; messages: { who: string; text: string; tell: string }[]; tap: string }
  /** A sheet of paper that fills in line by line. Later beats can mark lines, cross them out and change the total. */
  | { kit: "sheet"; title: string; rows: { left: string; right?: string; ink?: Ink; beat?: number }[]; mark?: { beat: number; rows: number[]; as: "ring" | "strike" | "tick" }[]; total?: { name: string; at: string[]; ink?: Ink[] } }
  /** Numbers go in at the top, one answer comes out. Every number can be turned. */
  | { kit: "machine"; inputs: Grip[]; sum: "size" | "wipe" | "rsi" | "average" | "total" | "left"; out: { name: string; show: string } }
  /** One big ball and the small ones tied to it. */
  | { kit: "tether"; big: string; small: { name: string; pull: number; show?: string }[]; grip: Grip }
  /** A hundred coin tosses. The longest run glows. */
  | { kit: "toss"; words: { run: string; again: string; heads: string; tails: string } }
  /** Fall down one side, climb the other: the way back is longer. */
  | { kit: "climb"; grip: Grip; words: { fall: string; back: string } };

export type Flood = "night" | "room" | "red" | "gold" | "paper" | "green";
export interface Panel {
  /** Which "## heading" of the lesson this shows, counted from 0. The page takes the title and the full words from there. */
  part: number;
  /** One short sentence per beat. The picture changes with each. */
  beats: string[];
  flood: Flood;
  /** What the picture shows and what to conclude, with its numbers. For people who cannot see it, and for search. */
  alt: string;
  /** The first time a trading word is used, its meaning stands beside it. */
  term?: [word: string, meaning: string];
  /** What the finger can do here. */
  hand?: string;
  /** "Example", or where real numbers come from. */
  tag?: string;
  /** Written above the title: "Try it", "The mistake". */
  kind?: "try" | "mistake";
  art: Art;
  /** Where the words stand on a wide screen. */
  words?: "left" | "right";
}
export interface Board {
  /** The picture that opens the lesson. Its words are the title, the promise and the first lines of the lesson. */
  hook: { art: Art; alt: string; hand?: string; tag?: string; flood?: Flood };
  panels: Panel[];
}
