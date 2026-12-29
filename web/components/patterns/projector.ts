import { Glow } from "@/components/academy/glow/gl";
import { Small } from "@/components/academy/glow/solids";
import type { Solid } from "@/lib/ui/solid";

interface Card {
  el: HTMLCanvasElement;
  pen: CanvasRenderingContext2D;
  solid: Solid;
  world?: Small;
  seen: boolean;
  hot: boolean;
  born: number;
  yaw: number;
  done: boolean;
}
const WIDE = 520;
const HIGH = 325;

/** One 3D picture maker for all cards. It draws a card, copies the result into it, and goes to the next. Only cards on the screen, only when something changed. */
export class Projector {
  private readonly glow = new Glow(document.createElement("canvas"));
  private readonly cards = new Map<Element, Card>();
  private frame = 0;
  private turn = 0;
  private readonly watch = new IntersectionObserver((list) => {
    for (const e of list) {
      const c = this.cards.get(e.target);
      if (!c) continue;
      c.seen = e.isIntersecting;
      if (c.seen && !c.born) c.born = performance.now();
    }
    this.wake();
  });
  private readonly onScroll = () => this.wake();

  constructor(private readonly light: boolean, private readonly still: boolean) {
    this.glow.fit(WIDE, HIGH, 1);
    if (!still) window.addEventListener("scroll", this.onScroll, { passive: true });
  }
  add(el: HTMLCanvasElement, solid: Solid) {
    const pen = el.getContext("2d");
    if (!pen) return () => {};
    el.width = WIDE;
    el.height = HIGH;
    const card: Card = { el, pen, solid, seen: false, hot: false, born: 0, yaw: 9, done: false };
    this.cards.set(el, card);
    this.watch.observe(el);
    const host = el.closest("li") ?? el;
    const hot = () => {
      Object.assign(card, { hot: true, born: performance.now(), done: false });
      this.wake();
    };
    const cool = () => (card.hot = false);
    if (!this.still) {
      host.addEventListener("pointerenter", hot);
      host.addEventListener("focusin", hot);
      host.addEventListener("pointerleave", cool);
      host.addEventListener("focusout", cool);
    }
    return () => {
      this.watch.unobserve(el);
      this.cards.delete(el);
      host.removeEventListener("pointerenter", hot);
      host.removeEventListener("focusin", hot);
      host.removeEventListener("pointerleave", cool);
      host.removeEventListener("focusout", cool);
    };
  }
  private wake() {
    if (!this.frame) this.frame = requestAnimationFrame(this.loop);
  }
  private readonly loop = (now: number) => {
    this.frame = 0;
    if (this.glow.lost) return;
    const list = [...this.cards.values()].filter((c) => c.seen);
    let left = this.light ? 2 : 5;
    let more = false;
    for (let k = 0; k < list.length; k++) {
      const c = list[(k + this.turn) % list.length];
      const built = this.still ? 1 : Math.min(1, (now - c.born) / 1100);
      let yaw = -0.42;
      if (!this.still) {
        const r = c.el.getBoundingClientRect();
        // Cards turn as they travel up the screen, each a little differently by its place in the row.
        yaw = 0.62 - ((r.top + r.height / 2) / innerHeight) * 1.2 + ((r.left + r.width / 2) / innerWidth - 0.5) * 0.5;
        if (c.hot) yaw += Math.sin((now - c.born) / 700) * 0.5;
      }
      if (c.done && Math.abs(yaw - c.yaw) < 0.012) continue;
      if (left-- <= 0) {
        this.turn += k;
        more = true;
        break;
      }
      c.world ??= new Small(c.solid);
      c.yaw = yaw;
      c.world.paint(this.glow, { yaw, pitch: 0.16, built, time: now / 1000 });
      c.pen.clearRect(0, 0, WIDE, HIGH);
      c.pen.drawImage(this.glow.canvas, 0, 0);
      c.el.dataset.on = "true";
      c.done = built === 1;
      if (built < 1 || c.hot) more = true;
    }
    if (more) this.wake();
  };
  dispose() {
    cancelAnimationFrame(this.frame);
    window.removeEventListener("scroll", this.onScroll);
    this.watch.disconnect();
    this.glow.dispose();
  }
}
