# Data map

What the website stores about people, why, and for how long. Written to prepare for India's Digital Personal Data Protection (DPDP) Rules, 2025. **This is a working list for a lawyer, not legal advice.** The Rules were notified in November 2025, and most duties are reported to start 18 months later, around mid-May 2027. Confirm the exact date and duties with the lawyer.

Learning and reading signals need no account. Without one, nothing is stored about a visitor unless they join a waiting list.

## Stored about a person with an account

| Data | Table | Why | Kept until |
|---|---|---|---|
| Email address, date joined | `users` | Sign-in | Account deleted |
| Sign-in sessions (no address or device details) | `sessions` | Staying signed in | 30 days, sign-out or deletion |
| Google account number, if Google sign-in is used (no name, photo or Google tokens) | `accounts` | Sign-in | Account deleted |
| Sign-in codes, as a hash | `verifications` | Sign-in | 10 minutes, then removed by the daily clean-up |
| 18+ and privacy policy confirmations, with version and time | `consents` | Proof of consent | Account deleted |
| Lessons opened and finished, streak | `lesson_progress`, `streaks` | Saving progress | Account deleted |
| PRO access: from, until, given by hand | `entitlements` | Opening locked signals | Account deleted |
| Deletion links, as a hash | `deletion_tokens` | Deleting without signing in | 1 hour, then the daily clean-up |

## Stored about a person without an account

| Data | Table | Why | Kept until |
|---|---|---|---|
| Email, which list (PRO or the app), language, consent version, date | `waitlist` | One email when PRO or the app is ready | They use the removal link, or delete an account with the same email |

The owner can download the waiting list as a file. Copies on a computer are not removed when someone leaves, so delete old copies.

Also stored, but not readable as personal data:

- **Request counts** (`rate_limits`): a scrambled key made from the network address, email or account id, used to stop abuse. Up to 1 hour, then the daily clean-up.
- **Admin records** (`audit_log`): what admins did, under an internal id with no email. Kept permanently, because an audit log that can be deleted proves nothing.

**Never stored:** names, photos, phone numbers, network addresses, device details, card details, wallet addresses, holdings, exchange keys.

## Companies that handle data for us

| Company | What it sees | Status |
|---|---|---|
| Neon (database), Singapore | Everything above | Project created, still empty |
| Vercel (hosting) | All web traffic, including network addresses in its own logs | Not set up yet |
| Resend (email) | Email addresses and the messages sent to them | Not set up yet |
| Google (optional sign-in) | That a person signed in here | Set up for local testing |
| Binance (price history) | Nothing about visitors: only our server contacts it | In use |

Choose the regions when these are set up, and list them in the privacy policy.

## What a person can do

| Right | How |
|---|---|
| See and download their data | `GET /api/account/export` while signed in |
| Delete everything | `POST /api/account/delete` while signed in, or the page at `/api/account/delete`, which works from any link with no sign-in |
| Withdraw consent | Delete the account: both consents are needed to hold one. For a waiting list, the link in every email |
| Correct data | Email is the only fact held. Changing it is not built: delete and join again |

Deletion is immediate in the live database. Neon keeps a restore history, now set to 6 hours, so deleted data can still exist there until that window passes. Put the final length in the privacy policy.

## Still to decide

- Privacy policy text and its version. When it changes, update `CONSENT_VERSIONS` in `server/auth.ts`. Asking existing users to accept a new version is not built.
- A contact for privacy complaints.
- Who tells users and the Data Protection Board if there is a breach, and how fast.
- Whether ticking "I am 18 or older" is enough. It is a statement by the visitor, not a check.
