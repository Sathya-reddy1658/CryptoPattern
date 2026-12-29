"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { motionAllowed } from "@/lib/ui/motion";

/** Leans towards the cursor when it comes close. */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 16 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 16 });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !motionAllowed()) return;
    const box = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - box.left - box.width / 2) * 0.28);
    y.set((e.clientY - box.top - box.height / 2) * 0.4);
  };
  const rest = () => {
    x.set(0);
    y.set(0);
  };
  return (
    <motion.div style={{ x, y }} className={className} onPointerMove={move} onPointerLeave={rest}>
      {children}
    </motion.div>
  );
}
