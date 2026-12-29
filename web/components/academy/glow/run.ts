import { Glow } from "./gl";

export interface Frame {
  time: number;
  delta: number;
  width: number;
  height: number;
  /** Cursor from -1 to 1, eased. */
  aim: { x: number; y: number };
  /** A weak or small device: fewer boxes and no halos. */
  light: boolean;
  still: boolean;
}
export type Paint = (glow: Glow, frame: Frame) => void;

/** Draws while the box is on screen, stops when it is not, and lowers the sharpness when frames come too slowly. */
export function run(canvas: HTMLCanvasElement, host: HTMLElement, paint: Paint, { light, still }: { light: boolean; still: boolean }) {
  const glow = new Glow(canvas);
  let sharp = light ? 1.25 : 1.75;
  let frame = 0;
  let last = 0;
  let time = 0;
  let slow = 0;
  let seen = false;
  const aim = { x: 0, y: 0 };
  const goal = { x: 0, y: 0 };
  let [width, height] = [host.clientWidth, host.clientHeight];
  const draw = (delta: number) => {
    glow.fit(width, height, sharp);
    paint(glow, { time, delta, width, height, aim, light, still });
  };
  const loop = (now: number) => {
    const gap = last ? now - last : 16;
    last = now;
    const delta = Math.min(0.05, gap / 1000);
    time += delta;
    slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 40 && sharp > 0.8) {
      sharp = Math.max(0.8, sharp - 0.35);
      slow = 0;
    }
    aim.x += (goal.x - aim.x) * Math.min(1, delta * 4);
    aim.y += (goal.y - aim.y) * Math.min(1, delta * 4);
    draw(delta);
    frame = seen && !glow.lost ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (still) {
      // One picture for each scroll position is enough when animation is off.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => draw(0));
    } else if (!frame && seen) {
      last = 0;
      frame = requestAnimationFrame(loop);
    }
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    goal.x = (e.clientX / window.innerWidth) * 2 - 1;
    goal.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const watch = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) wake();
  });
  watch.observe(host);
  const size = new ResizeObserver(() => {
    [width, height] = [host.clientWidth, host.clientHeight];
    wake();
  });
  size.observe(host);
  if (still) window.addEventListener("resize", wake);
  else window.addEventListener("pointermove", move, { passive: true });
  return () => {
    seen = false;
    cancelAnimationFrame(frame);
    watch.disconnect();
    size.disconnect();
    window.removeEventListener("pointermove", move);
    window.removeEventListener("resize", wake);
    glow.dispose();
  };
}
