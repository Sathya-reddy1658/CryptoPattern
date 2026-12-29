import { adminForm } from "@/server/admin/form";
import { emailSoon } from "@/server/alerts/send";
import { seeOther } from "@/server/html";
import { fetchLivePrice } from "@/server/market/exchange";
import { signalForm } from "@/server/signals/input";
import { createSignal } from "@/server/signals/log";
import { FEES_RATE } from "@/server/signals/state";

const MINUTE = 60_000;

export const POST = adminForm(signalForm, async (form, admin) => {
  const { id, symbol, direction, timeframe, pattern, entry, stop, tp1, tp2, tp3, reason, waitHours } = form;
  await createSignal(admin.id, id, {
    symbol,
    direction,
    timeframe,
    pattern,
    entry,
    stop,
    targets: [tp1, tp2, tp3],
    reason,
    expiresAt: new Date(Math.ceil((Date.now() + waitHours * 60 * MINUTE) / MINUTE) * MINUTE).toISOString(),
    marketPrice: await fetchLivePrice(symbol),
    feesRate: FEES_RATE,
    example: false,
  });
  emailSoon();
  return seeOther(`/admin/signals/${id}`);
});
