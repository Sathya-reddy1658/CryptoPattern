/*
 * Sign-in routes. An account is optional: it only saves progress.
 * Always show the 18+ and privacy boxes on the sign-in form and send their values. They are needed only when
 * the email is new, but the form must not reveal whether an email already has an account.
 */

export type SignInMethod = "email" | "google";

// GET /api/auth/session

export type SessionResponse =
  | { signedIn: false; signInMethods: SignInMethod[] }
  | { signedIn: true; email: string; createdAt: string; pro: boolean; signInMethods: SignInMethod[] };

// POST /api/auth/email/send-code

export interface SendCodeRequest {
  email: string;
}

/** The same answer whether or not the email has an account. */
export interface SendCodeResponse {
  sent: true;
}

/** The two confirmations a new account needs. */
export interface SignUpConsents {
  ageConfirmed?: boolean;
  privacyAccepted?: boolean;
}

// POST /api/auth/email/sign-in (sets the session cookie)

export interface EmailSignInRequest extends SignUpConsents {
  email: string;
  /** Six digits. */
  code: string;
}

export interface SignInResponse {
  signedIn: true;
}

// POST /api/auth/google/start: then send the browser to `url`.
// Google returns the visitor to `returnTo`. On failure `?error=...` is added.

export interface GoogleStartRequest extends SignUpConsents {
  /** A path on this site, for example "/lessons". */
  returnTo?: string;
}

export interface GoogleStartResponse {
  url: string;
}

// POST /api/auth/sign-out

export interface SignOutResponse {
  signedOut: true;
}

// POST /api/account/sign-out-all: ends every session of this account on every device, this one too. Body: {}

export interface SignOutAllResponse {
  signedOut: true;
}
