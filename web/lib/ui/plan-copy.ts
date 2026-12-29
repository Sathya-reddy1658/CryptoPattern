import "server-only";
import { plan } from "@/config/plan";
import type { Locale } from "@/lib/contracts";
import { proCopy } from "./copy";
import { fill } from "./fill";
import { ready, type Feature } from "./ready";

const inr = (n: number) => n.toLocaleString("en-IN");
export const planNumbers = {
  monthly: inr(plan.monthly),
  yearly: inr(plan.yearly),
  saving: inr(plan.monthly * 12 - plan.yearly),
  freeQuestions: plan.assistant.free,
  proQuestions: plan.assistant.pro,
};
export const withPlan = (s: string) => fill(s, planNumbers);

/** The plan cards, table and questions, with every feature that works today put in its place. */
export function planCopy(locale: Locale) {
  const p = proCopy[locale];
  const on = p.whenReady.filter((f) => ready.has(f.feature as Feature));
  const rows = p.table.rows.map((r) => [...r]);
  for (const f of on) {
    const at = rows.findIndex((r) => r[0] === f.after);
    rows.splice(at === -1 ? rows.length : at + 1, 0, f.row);
  }
  const extra = (key: "free" | "pro") => on.flatMap((f) => (f[key] ? [f[key]] : []));
  return {
    rows: rows.map((r) => r.map(withPlan)),
    free: [...p.plans[0].features, ...extra("free")].map(withPlan),
    pro: [...p.plans[1].features, ...extra("pro")].map(withPlan),
    sections: on.flatMap((f) => (f.section ? [{ feature: f.feature, ...f.section }] : [])),
    faq: [...p.faq.items, ...on.flatMap((f) => (f.faq ? [f.faq] : []))],
  };
}
