import { randomUUID } from "node:crypto";
import { listContent } from "@/server/admin/content-status";
import { adminPage } from "@/server/admin/page";
import { INTERVAL_MS } from "@/server/market/candles";
import { SYMBOL_LIST } from "@/server/market/symbols";
import { FEES_RATE } from "@/server/signals/state";
import { AdminHeader } from "../../ui";
import { NewSignalForm } from "./form";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function NewSignalPage() {
  await adminPage("/admin/signals/new");
  const patterns = (await listContent()).filter((p) => p.type === "patterns" && p.locale === "en");
  return (
    <>
      <AdminHeader title="New signal" />
      <NewSignalForm
        id={randomUUID()}
        symbols={SYMBOL_LIST}
        patterns={patterns.map((p) => p.slug)}
        intervalMs={INTERVAL_MS}
        feesRate={Number(FEES_RATE)}
      />
    </>
  );
}
