"use client";

import { useSyncExternalStore } from "react";

export interface Device {
  /** Phones, and computers with little memory, get the lighter 3D scene. */
  light: boolean;
  webgl: boolean;
}

let found: Device | null = null;
function detect(): Device {
  if (found) return found;
  let webgl = false;
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    webgl = context !== null;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    // No 3D here: the still versions stay.
  }
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  found = { webgl, light: window.matchMedia("(pointer: coarse), (max-width: 899px)").matches || memory <= 4 };
  return found;
}

const never = () => () => {};
/** Null on the server and until the page is interactive. */
export const useDevice = () => useSyncExternalStore<Device | null>(never, detect, () => null);
