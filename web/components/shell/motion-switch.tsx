"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/contracts";
import { setMotion, useMotionAllowed } from "@/lib/ui/motion";

export function MotionSwitch({ locale }: { locale: Locale }) {
  const on = useMotionAllowed();
  useEffect(() => {
    document.documentElement.dataset.motion = on ? "on" : "off";
  }, [on]);
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => setMotion(!on)} className="link min-h-11 text-left">
      {locale === "en" ? `Animation: ${on ? "on" : "off"}` : `Animation: ${on ? "chalu" : "band"}`}
    </button>
  );
}
