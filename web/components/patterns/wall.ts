"use client";

import { useEffect, useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { useMotionAllowed } from "@/lib/ui/motion";
import { ramp, smooth } from "@/lib/ui/trade";
import type { Berth, Target } from "./sky-scene";

/** The round wall of 45: three rows on the inside of a drum, with the reader in the middle. */
export const ROWS = 3;
/** Degrees between two rows. Also in gallery.css. */
const TILT = 20;
/** Where the round wall is on the page, in pixels of the space. */
export interface Room {
  el: HTMLElement;
  x: number;
  y: number;
  w: number;
  top: number;
  bottom: number;
  radius: number;
  card: { w: number; h: number; label: number };
}
export interface Turning {
  /** How far it is turned, in degrees. */
  at: number;
  /** 0 outside in front of the ball, 1 in the middle of it. */
  dive: number;
}

export function roomOf(root: HTMLElement, spot: (node: Element) => Berth): Room | null {
  const el = root.querySelector<HTMLElement>("[data-wall]");
  const card = el?.querySelector<HTMLElement>(".drum-card");
  if (!el || !card) return null;
  const s = spot(el);
  return { el, x: s.x, y: s.y, w: s.w, top: s.y - s.h / 2, bottom: s.y + s.h / 2, radius: parseFloat(getComputedStyle(card).getPropertyValue("--r")) * 16, card: { w: card.offsetWidth, h: card.offsetHeight, label: 38 } };
}

const slice = (count: number) => 360 / Math.ceil(count / ROWS);
const column = (i: number) => Math.floor(i / ROWS) + (i % ROWS === 1 ? 0.5 : 0);
const inDrum = ({ at, dive }: Turning) => ({ turn: -at + (1 - dive) * 120, lean: (1 - dive) * -38, near: dive * 1.9 - 0.9 });

/** The same place as the CSS card, so the solid shape stands exactly in its frame. */
export function inWall(t: Target, i: number, room: Room, turning: Turning, eye: { far: number; x: number; y: number }, seen: number) {
  const rad = Math.PI / 180;
  const { turn, lean, near } = inDrum(turning);
  const [a, b, d] = [(turn - column(i) * slice(45)) * rad, ((i % ROWS) - 1) * TILT * rad, lean * rad];
  const r = room.radius;
  // A little above the middle of the card, because its name is at the bottom, and a little in front of it.
  const [up, out] = [-room.card.label / 2, 10 - r];
  const [y1, z1] = [up * Math.cos(b) - out * Math.sin(b), up * Math.sin(b) + out * Math.cos(b)];
  const [x, z2] = [z1 * Math.sin(a), z1 * Math.cos(a)];
  const [y, z] = [y1 * Math.cos(d) - z2 * Math.sin(d), y1 * Math.sin(d) + z2 * Math.cos(d) + near * r];
  const face = [Math.cos(b) * Math.sin(a), -Math.sin(b), Math.cos(b) * Math.cos(a)];
  const toward = [face[0], face[1] * Math.cos(d) - face[2] * Math.sin(d), face[1] * Math.sin(d) + face[2] * Math.cos(d)];
  const [px, py] = [room.x + x, room.y + y];
  const front = toward[0] * (eye.x - px) + toward[1] * (eye.y - py) + toward[2] * (eye.far - z);
  const grow = eye.far / Math.max(1, eye.far - z);
  const [sx, sy] = [(eye.x + (px - eye.x) * grow - (room.x - room.w / 2)) / room.w, (eye.y + (py - eye.y) * grow - room.top) / (room.bottom - room.top)];
  const edge = ramp(sx, -0.05, 0.08) * (1 - ramp(sx, 0.92, 1.05)) * ramp(sy, 0.04, 0.16) * (1 - ramp(sy, 0.9, 1.02));
  Object.assign(t, { x: px, y: py, z, w: room.card.w * 0.86, h: (room.card.h - room.card.label) * 0.82, seen: front > 0 && z < eye.far * 0.8 ? seen * edge : 0, turn: 0, big: false });
  t.wall = { ry: -Math.atan2(Math.sin(a), Math.cos(a)), rx: -b, lean: -d };
}

/** The first six cards fill the first two columns; from here both are in view. */
const FRONT = -16;

/** Turns the wall: it drifts, follows the finger, and brings a card to the front. */
export function useWall(root: RefObject<HTMLElement | null>, count: number) {
  const drum = useRef<HTMLDivElement>(null);
  const state = useRef<Turning>({ at: FRONT, dive: 1 });
  /** While the first six are lit it only looks around them; otherwise it drifts. */
  const hand = useRef({ calm: true, pace: 0, goal: null as number | null, held: false, x: 0, begun: 0, touched: false });
  const moving = useMotionAllowed();

  useEffect(() => {
    const [host, box] = [root.current?.querySelector<HTMLElement>("[data-wall]"), drum.current];
    if (!host || !box) return;
    let frame = 0;
    let last = 0;
    const loop = (time: number) => {
      frame = requestAnimationFrame(loop);
      const step = Math.min(50, time - last) / 16.7;
      last = time;
      const [s, h] = [state.current, hand.current];
      if (h.goal !== null) {
        s.at += (h.goal - s.at) * (moving ? Math.min(1, 0.12 * step) : 1);
        if (Math.abs(h.goal - s.at) < 0.05) h.goal = null;
      } else if (!h.held) {
        s.at += h.pace * step;
        h.pace *= Math.pow(0.94, step);
        // It drifts until someone takes hold of it.
        if (!h.touched && moving) s.at = h.calm ? FRONT + Math.sin(time / 2600) * 4 : s.at - 0.045 * step;
      }
      const { top, height } = host.getBoundingClientRect();
      const screen = window.innerHeight;
      s.dive = moving ? smooth(ramp((screen - top) / (screen + height), -0.02, 0.42)) : 1;
      const { turn, lean, near } = inDrum(s);
      box.style.transform = `translateZ(calc(var(--r) * ${near.toFixed(4)})) rotateX(${lean.toFixed(3)}deg) rotateY(${turn.toFixed(3)}deg)`;
    };
    const watch = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame(loop);
    });
    watch.observe(host);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [root, moving]);

  const wall = {
    /** The first six in front, or the whole wall moving again. */
    rest(calm: boolean) {
      const h = hand.current;
      Object.assign(h, { calm, touched: calm, pace: 0, goal: calm ? FRONT : null });
    },
    /** Brings the wall fully onto the screen, so what was pulled out can be seen. */
    show() {
      const el = root.current?.querySelector("[data-wall]");
      if (!el) return;
      const { top, bottom } = el.getBoundingClientRect();
      if (top < -60 || bottom > window.innerHeight + 60) el.scrollIntoView({ block: "center", behavior: moving ? "smooth" : "auto" });
    },
    face(i: number) {
      const [s, h] = [state.current, hand.current];
      const want = -column(i) * slice(count);
      Object.assign(h, { touched: true, pace: 0, goal: s.at + ((((want - s.at) % 360) + 540) % 360) - 180 });
    },
    nudge(by: number) {
      const h = hand.current;
      h.touched = true;
      h.goal = (h.goal ?? state.current.at) + by * slice(count) * 2;
    },
    down(e: PointerEvent) {
      Object.assign(hand.current, { held: true, x: e.clientX, begun: e.clientX, pace: 0, goal: null, touched: true });
    },
    move(e: PointerEvent<HTMLElement>) {
      const h = hand.current;
      if (!h.held) return;
      if (Math.abs(e.clientX - h.begun) > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
      h.pace = (e.clientX - h.x) * 0.14;
      state.current.at += h.pace;
      h.x = e.clientX;
    },
    up: () => void (hand.current.held = false),
    dragged: (e: MouseEvent) => e.detail > 0 && Math.abs(e.clientX - hand.current.begun) > 6,
  };
  return { wall, drum, state };
}
