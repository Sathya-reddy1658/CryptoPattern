import { escapeHtml, htmlPage } from "../html";
import { FarFromMarketError, gapFromMarket } from "../signals/price-check";

/** Runs a save. If the price is far from the market, shows a warning page that can send the same form again. */
export async function withPriceWarning(
  action: "/api/admin/signals/open" | "/api/admin/signals/close",
  fields: Record<string, string>,
  save: () => Promise<Response>,
): Promise<Response> {
  try {
    return await save();
  } catch (error) {
    if (!(error instanceof FarFromMarketError)) throw error;
    const gap = gapFromMarket(error.typed, error.marketPrice) * 100;
    const hidden = Object.entries({ ...fields, confirm: "yes", acceptFar: "yes" })
      .map(([name, value]) => `<input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}">`)
      .join("");
    return htmlPage(
      "Check the price: nothing is saved yet",
      `<p>You typed <strong>${escapeHtml(error.typed)}</strong>. The market price right now is <strong>${escapeHtml(error.marketPrice)}</strong>.</p>
<p>Your price is <strong>${Math.abs(gap).toFixed(2)}% ${gap > 0 ? "above" : "below"}</strong> the market.</p>
<p>A typing mistake? Use your browser's Back button and fix it.</p>
<p>If the price is right, you can still save it. The entry will be marked "far from market" forever.</p>
<form method="post" action="${action}">${hidden}<button>Save it, marked "far from market"</button></form>`,
      409,
    );
  }
}
