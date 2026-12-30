"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { plan } from "@/config/plan";

export type PerkId = "signals" | "course" | "journal" | "alerts" | "marketReplay" | "weeklyReview" | "assistant";
export type Perk = { id: PerkId; name: string; free: string; pro: string };
export type ProRoomProps = { perks: Perk[]; labels: { free: string; pro: string }; price: string };

const LESSONS = 40;
const FREE_LESSONS = 32;
/** Small steps that light up one after another. */
const late = (i: number, ms: number) => ({ transitionDelay: `${i * ms}ms` }) as CSSProperties;
/** A part that is lit on both plans, or on PRO only. */
const lit = (free: boolean) => (free ? "lit" : "lit lit-pro");

/** One little drawing for each thing. Shapes only: they show no results and no prices. */
const PICTURE: Record<PerkId, ReactNode> = {
  signals: (
    <svg viewBox="0 0 300 64">
      {[30, 14, 38, 22, 6, 28, 12].map((y, i) => (
        <g key={i} className={lit(i === 1 || i === 4)} style={late(i, 45)} transform={`translate(${i * 43} 0)`}>
          <rect x={0.75} y={0.75} width={34.5} height={62.5} rx={9} className="perk-glass" />
          <path d={`M9 ${y + 4}h18`} className="perk-up" />
          <path d={`M9 ${y + 12}h18`} className="perk-line" />
          <path d={`M9 ${y + 20}h18`} className="perk-down" />
        </g>
      ))}
    </svg>
  ),
  course: (
    <svg viewBox="0 0 128 64">
      {Array.from({ length: LESSONS }, (_, i) => (
        <rect key={i} x={(i % 10) * 13} y={Math.floor(i / 10) * 16 + 2} width={9.500} height={11} rx={3} className={`${lit(i < FREE_LESSONS)} ${i < FREE_LESSONS ? "perk-soft" : "perk-gold"}`} style={late(Math.max(0, i - FREE_LESSONS), 45)} />
      ))}
    </svg>
  ),
  journal: (
    <svg viewBox="0 0 128 64">
      <path d="M0 34h128" className="perk-axis" />
      {[16, -20, 24, -14, -24, 12, -18, 20, 15, -11].map((h, i) => (
        <rect key={i} x={i * 13} y={h > 0 ? 32 - h : 36} width={9} height={Math.abs(h)} rx={2.500} className={`${lit(i < 3)} ${h > 0 ? "perk-win" : "perk-loss"}`} style={late(i, 35)} />
      ))}
    </svg>
  ),
  alerts: (
    <svg viewBox="0 0 128 64">
      <g className={lit(false)}>
        <rect x={1} y={13} width={66} height={46} rx={10} className="perk-glass" />
        <path d="m8 23 26 19 26-19" className="perk-line" />
        <circle cx={67} cy={14} r={8} className="perk-gold" />
      </g>
    </svg>
  ),
  marketReplay: (
    <svg viewBox="0 0 128 64">
      {[30, 24, 32, 20, 14, 22, 10, 16].map((y, i) => (
        <g key={i} className={lit(false)} style={late(i, 55)}>
          <path d={`M${i * 16 + 5} ${y - 6}v34`} className={i % 3 === 2 ? "perk-down" : "perk-up"} />
          <rect x={i * 16} y={y} width={10} height={20} rx={2.500} className={i % 3 === 2 ? "perk-loss" : "perk-win"} opacity={i > 4 ? 0.3 : 1} />
        </g>
      ))}
      <path d="M77 0v64" className={`${lit(false)} perk-head`} />
    </svg>
  ),
  weeklyReview: (
    <svg viewBox="0 0 128 64">
      {[20, 30, 14, 58, 24, 18, 27].map((h, i) => (
        <rect key={i} x={i * 18.500} y={62 - h} width={12} height={h} rx={3.500} className={`${lit(false)} ${i === 3 ? "perk-loss" : "perk-soft"}`} style={late(i, 45)} />
      ))}
    </svg>
  ),
  assistant: (
    <svg viewBox="0 0 128 64">
      {Array.from({ length: plan.assistant.pro }, (_, i) => (
        <circle key={i} cx={(i % 10) * 13 + 4.500} cy={Math.floor(i / 10) * 13 + 6} r={3.750} className={`${lit(i < plan.assistant.free)} perk-gold`} style={late(i, 9)} />
      ))}
    </svg>
  ),
};

/** What PRO adds, one pane of glass for each thing. The switch shows the same panes on the free plan. */
export function ProRoom({ perks, labels, price }: ProRoomProps) {
  const [pro, setPro] = useState(true);
  return (
    <div className="perks" data-plan={pro ? "pro" : "free"}>
      <div className="perks-head">
        <div className="perks-switch">
          <i aria-hidden />
          <button type="button" aria-pressed={!pro} onClick={() => setPro(false)}>
            {labels.free}
          </button>
          <button type="button" aria-pressed={pro} onClick={() => setPro(true)}>
            {labels.pro}
          </button>
        </div>
        <p className="perks-price" aria-live="polite">
          {pro ? price : "₹0"}
        </p>
      </div>
      <ul className="perks-wall">
        {perks.map((p) => (
          <li key={p.id} className="perk" data-wide={p.id === "signals" || (perks.length === 6 && p.id === "journal")}>
            <span aria-hidden className="perk-picture">
              {PICTURE[p.id]}
            </span>
            <span className="perk-name">{p.name}</span>
            <span key={String(pro)} className="perk-value">
              {pro ? p.pro : p.free}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
