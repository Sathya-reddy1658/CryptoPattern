"use client";

import { useRef, type PointerEvent, type RefObject } from "react";
import { LogoMark } from "@/components/shell/logo";
import { motionAllowed } from "@/lib/ui/motion";
import { accountStore } from "@/lib/ui/store";

/** The black and gold card itself. */
export function CardFace({ name, brand, card }: { name: string; brand: string; card?: RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={card} className="member-card flex flex-col justify-between p-6 md:p-8">
      <span className="flex items-start justify-between">
        <span className="display flex items-center gap-2 text-xl">
          <LogoMark className="h-9" /> {brand}
        </span>
        <span className="display text-3xl text-[#ffe08a]">PRO</span>
      </span>
      <svg viewBox="0 0 200 40" aria-hidden className="w-3/5" fill="#e9c063">
        {[14, 20, 12, 24, 18, 30, 22, 34, 26].map((h, i) => (
          <g key={i}>
            <rect x={i * 22 + 7.5} y={38 - h - 2} width={1.4} height={h} />
            <rect x={i * 22 + 3} y={38 - h + 4} width={10} height={h - 9} opacity={i % 3 === 2 ? 0.35 : 1} />
          </g>
        ))}
      </svg>
      <span className="overflow-hidden text-ellipsis whitespace-nowrap text-lg font-semibold tracking-wide text-[#ffe9b8]">{name}</span>
    </div>
  );
}

/** The card, turning towards a mouse, and following a finger dragged across it. */
export function MemberCard({ name, member, alt, brand }: { name: string; member: string; alt: string; brand: string }) {
  const card = useRef<HTMLDivElement>(null);
  const { pro } = accountStore.use();
  const turn = (e: PointerEvent<HTMLDivElement>) => {
    const el = card.current;
    if (!el || !motionAllowed()) return;
    const b = e.currentTarget.getBoundingClientRect();
    el.style.setProperty("--ry", (((e.clientX - b.left) / b.width - 0.5) * 44).toFixed(1));
    el.style.setProperty("--rx", ((0.5 - (e.clientY - b.top) / b.height) * 30).toFixed(1));
  };
  const rest = () => {
    card.current?.style.removeProperty("--rx");
    card.current?.style.removeProperty("--ry");
  };
  return (
    <div role="img" aria-label={alt} className="grid touch-pan-y place-items-center py-10" onPointerMove={turn} onPointerLeave={rest}>
      <CardFace card={card} name={pro ? member : name} brand={brand} />
    </div>
  );
}
