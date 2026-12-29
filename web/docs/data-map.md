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
| Course levels finished | `level_completions` | Level cards | Account deleted |
| Trade journal: market, prices, size in rupees, fees, setup, mistakes, notes, real or paper | `journal_trades` | The person's own trade diary and statistics | They delete the trade, or the account |
| Paper trading, virtual money only: orders, prices, stops, results, which signal was practised, and the time of each | `paper_accounts`, `paper_trades`, `paper_fills` | The person's practice account | They reset it, or delete the account |
| Signal emails on or off, language, when turned on | `alert_settings` | Sending the emails they asked for | Account deleted |
| Which signal emails were sent, and when | `signal_emails` | Never sending the same one twice | 30 days |
| Saved risk settings: account size, risk per trade, fees, leverage | `risk_settings` | Filling in the calculators | They remove them, or delete the account |
| Assistant: that they saw the notice, its version and when | `consents` | Proof that they were told | Account deleted |
| Assistant: how many questions today. Never the words | `assistant_usage` | The daily limit | The next day's clean-up, or account deleted |
| Deletion links, as a hash | `deletion_tokens` | Deleting without signing in | 1 hour, then the daily clean-up |

## Stored about a person without an account

| Data | Table | Why | Kept until |
|---|---|---|---|
| Email, which list (PRO or the app), language, consent version, date | `waitlist` | One email when PRO or the app is ready | They use the removal link, or delete an account with the same email |
| Assistant, for a guest who accepted the notice: a random number in a cookie (`cp_guest`, on https `__Host-cp_guest`), and today's count under a scrambled form of it | `assistant_usage` | The daily limit, and remembering the notice and the 18+ answer | Cookie: 30 days. Count: the next day's clean-up |

Paper trading without an account stays in that browser only (`cp.paper` and `cp.paper.*`). It reaches us only if the person signs in and taps "Bring them over". The browser's copy is then emptied.

The owner can download the waiting list as a file. Copies on a computer are not removed when someone leaves, so delete old copies.

Also stored, but not readable as personal data:

- **Request counts** (`rate_limits`): a scrambled key made from the network address, email or account id, used to stop abuse. Up to 1 hour, or 24 hours for assistant questions by guests, then the daily clean-up.
- **Security log** (`security_events`): what was refused or looked unusual, for example a wrong code or too many requests, with the time in UTC. The account and the network address are stored only in scrambled form: the same person always gives the same letters, but the letters cannot be turned back without our secret key. No emails, codes, tokens, questions or readable addresses. 365 days, then the daily clean-up. At most 1,000 entries of each kind a day.
- **Assistant cost** (`assistant_spend`): dollars, calls and word counts for each day. Nothing about who asked or what.
- **Admin records** (`audit_log`): what admins did, under an internal id with no email. Kept permanently, because an audit log that can be deleted proves nothing.

**Never stored:** names, photos, phone numbers, network addresses, device details, card details, wallet addresses, exchange keys. We never connect to an exchange account: the journal and account size hold only what the person types in.

**Questions to the assistant** are never saved by us, and never written to a log. What a person types can still be sensitive, and it goes to Anthropic. Obvious emails, phone, card, Aadhaar and PAN numbers are taken out first, but a name or a story is not.

**For the lawyer:** the journal and account size are financial details about a person. They were not part of version 2, so the privacy policy must name them.

## Companies that handle data for us

| Company | What it sees | Status |
|---|---|---|
| Neon (database), Singapore | Everything above | Ready, no personal data yet |
| Vercel (hosting) | All web traffic, including network addresses in its own logs | Not set up yet |
| Resend (email) | Email addresses and the messages sent to them | Not set up yet |
| Google (optional sign-in) | That a person signed in here | Set up for local testing |
| Anthropic, USA (the assistant, only if someone uses it) | The question, the recent messages in that chat, matching lesson text, the signal on the page, and journal entries only after a yes each time. No name, email, account number or network address of the visitor: only our server contacts it | Built, not switched on for visitors |
| Binance (price history) | Nothing about visitors: only our server contacts it | In use |
| **Binance (live prices)**, and **Bybit** when Binance cannot be reached | **The visitor's network address and browser type, and which coins they look at.** The browser connects to the exchange directly on pages with live prices, also without an account. We send no name, email, account or trades. A browser may add cookies that exchange set earlier by itself | In use on this Mac. **The privacy policy must name both** |

Choose the regions when these are set up, and list them in the privacy policy.

## What a person can do

| Right | How |
|---|---|
| See and download their data | `GET /api/account/export` while signed in |
| Delete everything | `POST /api/account/delete` while signed in, or the page at `/api/account/delete`, which works from any link with no sign-in |
| Withdraw consent | Delete the account: both consents are needed to hold one. For a waiting list or signal emails, the link in every email |
| Correct data | Journal trades and settings can be changed at any time. Changing the email address is not built: delete and join again |

### What goes at once, and what stays

| | What | Why |
|---|---|---|
| **At once** | The account, every session on every device, progress, journal, paper trades, risk settings, PRO access, email settings, consents, and waiting list entries with the same email | They belong to the person |
| **About two weeks** | Daily backup copies on the owner's Mac: the newest 14 of each database. Copies made by hand before a change stay until the owner deletes them | To repair the site after a fault |
| **Up to one year** | Scrambled entries in the security log | To notice attacks and find out what happened |
| **Always** | Admin records (`audit_log`), for example "PRO given", under an internal number with no email | A log that can be deleted proves nothing |

With Neon as the live database, its own restore history (now set to 6 hours) also counts. So never promise that everything disappears at once. Put the final lengths in the privacy policy.

## Still to decide

- **For the lawyer:** is it enough to keep network addresses in scrambled form only, or must readable ones be kept, and for how long? CERT-In asks for 180 days of logs. Until there is an answer we store none in readable form.
- Privacy policy text and its version. When it changes, update `CONSENT_VERSIONS` in `server/auth.ts`. Asking existing users to accept a new version is not built.
- A contact for privacy complaints.
- Who tells users and the Data Protection Board if there is a breach. The steps are in `docs/incident-plan.md`.
- Whether ticking "I am 18 or older" is enough. It is a statement by the visitor, not a check.
