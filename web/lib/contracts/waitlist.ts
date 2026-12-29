import type { Locale } from "./content";

export type WaitlistName = "pro" | "app";

// POST /api/waitlist

export interface WaitlistRequest {
  email: string;
  list: WaitlistName;
  locale: Locale;
  /** The box "Email me about this. I am 18 or older." It must start unticked. */
  consent: true;
}

/** The same answer if the email was already on the list. An email with a removal link is sent the first time. */
export interface WaitlistResponse {
  joined: true;
}
