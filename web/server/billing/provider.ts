/**
 * What any payment company would have to provide. No company is chosen and no payment code exists:
 * the owner needs written approval from one first (shared brief, rule 11).
 */
export interface BillingProvider {
  readonly name: string;
  /** Where to send a person to pay for a plan. */
  startCheckout(input: { userId: string; planKey: string }): Promise<{ redirectUrl: string }>;
  cancel(input: { userId: string; planKey: string }): Promise<void>;
}

export class BillingUnavailableError extends Error {
  constructor() {
    super("Payments are not available.");
  }
}

/** The only provider today: refuses everything. */
export const stubProvider: BillingProvider = {
  name: "stub",
  startCheckout: async () => {
    throw new BillingUnavailableError();
  },
  cancel: async () => {
    throw new BillingUnavailableError();
  },
};

export const billing: BillingProvider = stubProvider;
