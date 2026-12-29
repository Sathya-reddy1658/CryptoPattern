"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/contracts";
import { setMotion, useMotionAllowed } from "@/lib/ui/motion";

export function MotionSwitch({ locale }: { locale: Locale }) {
  const on = useMotionAllowed();
  useEffect(() => {
    document.documentElement.dataset.motion = on ? "on" : "off";
  }, [on]);
  const label = locale === "en" ? "Animation" : "Animation";
  const state = on ? "on" : "off";
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => setMotion(!on)} className="min-h-11 text-left font-semibold underline decoration-2 underline-offset-4">
      {label}: {state}
    </button>
  );
}
