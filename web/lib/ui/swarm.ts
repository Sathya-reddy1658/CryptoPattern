import { seeded } from "./random";

/** The sky shows results from this many points above chance to this many below it. Wide enough for every tested pattern. */
export const SKY = { top: 28, bottom: -19 };
/** Percent from the top of the sky for a result so many points above chance. Never adjusted: the height is the result. */
export const skyHeight = (points: number) => ((SKY.top - points) / (SKY.top - SKY.bottom)) * 100;

/**
 * Finds room for every pattern. The height is always the exact result, so only the sideways place is chosen:
 * the spot that covers its neighbours least.
 */
export function swarm(points: number[]): { x: number; xs: number; y: number }[] {
  const place = (width: number, height: number, edge: number, wide: boolean) => {
    const random = seeded(45);
    const done: { x: number; y: number }[] = [];
    const out: number[] = [];
    points
      .map((p, i) => ({ p, i }))
      .sort((a, b) => b.p - a.p)
      .forEach(({ p, i }) => {
        const y = skyHeight(p);
        // On wide screens the headline and the read-out sit on the left, so far-out results stay on the right.
        const from = wide && (p > 7 || p < -7) ? 52 : edge;
        let best = { x: 50, cost: Infinity };
        for (let x = from; x <= 100 - edge; x += 1) {
          let cost = random() * 0.12;
          for (const o of done) cost += Math.max(0, 1 - Math.abs(o.x - x) / width) * Math.max(0, 1 - Math.abs(o.y - y) / height) * 10 + 0.02 / (1 + Math.abs(o.x - x) + Math.abs(o.y - y));
          if (cost < best.cost) best = { x, cost };
        }
        done.push({ x: best.x, y });
        out[i] = best.x;
      });
    return out;
  };
  const wide = place(7.6, 5.4, 5, true);
  const slim = place(18, 5, 10, false);
  return points.map((p, i) => ({ x: wide[i], xs: slim[i], y: Math.round(skyHeight(p) * 100) / 100 }));
}
