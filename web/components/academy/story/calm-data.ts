import { walkThrough } from "@/lib/ui/walk";
import { averageOf } from "./bars";

/** A fall, a turn and a rise. */
export const DAYS = walkThrough([90, 83, 86, 77, 81, 70, 74, 68, 79, 75, 88, 84, 96, 92, 104], 6, 4);
/** A rise, a rest and a fall. */
export const SIDES = walkThrough([70, 78, 75, 88, 84, 98, 94, 97, 93.5, 97, 94, 96, 86, 90, 77, 81, 68], 4, 6);

const least = (of: number[]) => of.indexOf(Math.min(...of));
export const lowOf = () => least(DAYS.map((c) => c.close));
/** The candle where the average of `n` closes stands lowest. */
export const turnOf = (n: number) => least(averageOf(DAYS, n)) + n - 1;
export const lateBy = (n: number) => turnOf(n) - lowOf();
