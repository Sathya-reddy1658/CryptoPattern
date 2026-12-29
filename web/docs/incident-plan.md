# If something goes wrong

One page, for the owner. Print it: you may need it when the site is down.

**When:** someone got in, data was seen or taken, the site shows things you did not write, a key was made public, or an alert email you cannot explain.

## 1. Write down the time (1 minute)

Note the date and time you noticed it, in India time, and what you saw. Take a screenshot. **The 6 hours for CERT-In start now.**

## 2. Switch off (5 minutes)

Admin panel, Settings. It asks for a new code from your phone first.

| What is wrong | Switch off |
|---|---|
| Fake or strange accounts | `sign_ups` |
| The assistant says bad things, or costs too much | `assistant` |
| A wrong or strange signal | `public_signals` |
| Paper trading loses or mixes up data | `paper_saves` |
| Someone else is in your account | Your account page, "Sign out on all devices" |
| Someone is in the admin panel, or you do not know what is wrong | Take the whole site offline. Ask Claude Code: "Stop the live site now" |

## 3. Save the evidence (10 minutes)

**Delete nothing.** Ask Claude Code to do this, or do it together:

- Make a copy of the database: run `~/crypto-pattern/bin/backup.sh`, then copy the newest files to another folder. The daily job removes old copies.
- Screenshot the admin pages Security and Audit log.
- Save the logs of the hosting company, the email company and Anthropic. They disappear after a while.

## 4. Change the keys, in this order

1. The password of **your email account**. Whoever reads your email can ask for sign-in codes.
2. The passwords of **GitHub, the hosting company and the database company**, with two-step login on.
3. **Database password** (`DATABASE_URL`).
4. **`AUTH_SECRET`**. This signs everyone out. Afterwards run `npm run admin -- reset-mfa your@email` and set up your phone again. Links in emails already sent (stop emails, leave the list) stop working.
5. **`CRON_SECRET`**, then the keys for **email, Anthropic and Google**. Delete the old key at each company: making a new one is not enough.

Start the site again only when you know how it happened and it is fixed.

## 5. Tell people

**CERT-In, within 6 hours of noticing.** This covers, among others: someone getting in without permission, a changed website, data stolen or leaked, harmful code, attacks on the server or the database.

- Email **incident@cert-in.org.in**, phone **1800-11-4949**, fax 1800-11-6969
- Form: https://www.cert-in.org.in/PDF/certinirform.pdf
- Send what you know now. CERT-In says the rest may follow later.

Write: *who you are, the website, when you noticed it, what happened, what you switched off, how to reach you.*

**A lawyer,** the same day, before you write to users.

**The people whose data it was.** Say plainly what happened, which data, what you did, what they should do, and who to ask. Do not guess, and do not make it sound smaller. From May 2027 the data protection rules also ask for this without delay, with a report to the Data Protection Board and details within 72 hours. Ask the lawyer for the exact duty.

**Money lost to fraud:** the person should call **1930** at once, or use cybercrime.gov.in.

## 6. Afterwards

Within a week, write half a page: what happened, how it was found, what fixed it, what stops it next time.

---

*Checked on 29 December 2026 at the source: the CERT-In address, the 6 hours, the kinds of incidents and "the rest may follow" (Directions No. 20(3)/2022 of 28 April 2022, and CERT-In's own questions and answers, 30). Not checked at an official source: the May 2027 duty and the number 1930. Check this page twice a year.*
