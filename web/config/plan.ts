/** The only place the PRO price and the free limits are written. Rupees. Confirmed by the owner on 29 December 2026. */
export const plan = {
  currency: "INR",
  monthly: 499,
  yearly: 3999,
  freeJournalTrades: 20,
  freeBreakdowns: 1,
  /** Paper trades in the journal, for everyone. */
  paperJournalTrades: 200,
  /** Assistant questions a day. */
  assistant: { guest: 3, free: 5, pro: 50 },
} as const;
