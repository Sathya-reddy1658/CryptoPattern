import type { ClosedSignal, GameAnswerResponse, GameRoundResponse, GameTotals, OpenSignal } from "@/lib/contracts";

/**
 * Fields and routes the backend branch added to lib/contracts/ that are not on this branch yet.
 * After the merge, replace these with the types from "@/lib/contracts" and delete this file.
 * Written as intersections so the code compiles both before and after the merge.
 */
export type Totals = GameTotals & { expectedByChance: number };
export type Round = GameRoundResponse & { hiddenCount: number };
export type Answer = Omit<GameAnswerResponse, "totals"> & { scale: { price: number; volume: number }; totals: Totals | null };
export type LoggedSignal = OpenSignal | (ClosedSignal & { closeNote: string });

export type SignInMethod = "email" | "google";
export type SessionResponse =
  | { signedIn: false; signInMethods: SignInMethod[] }
  | { signedIn: true; email: string; createdAt: string; signInMethods: SignInMethod[] };
export interface Consents {
  ageConfirmed: boolean;
  privacyAccepted: boolean;
}
