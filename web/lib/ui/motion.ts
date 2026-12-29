"use client";

import { useSyncExternalStore } from "react";

const KEY = "cp.motion";
const listeners = new Set<() => void>();
const query = "(prefers-reduced-motion: reduce)";

function subscribe(fn: () => void) {
  const media = window.matchMedia(query);
  listeners.add(fn);
  media.addEventListener("change", fn);
  return () => {
    listeners.delete(fn);
    media.removeEventListener("change", fn);
  };
}

/** True when animation is allowed by both the phone setting and the switch in our footer. */
export function motionAllowed(): boolean {
  if (window.matchMedia(query).matches) return false;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return document.documentElement.dataset.motion !== "off";
  }
}

export function setMotion(on: boolean) {
  document.documentElement.dataset.motion = on ? "on" : "off";
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // The choice then lasts until the page closes.
  }
  listeners.forEach((fn) => fn());
}

export const useMotionAllowed = () => useSyncExternalStore(subscribe, motionAllowed, () => true);
