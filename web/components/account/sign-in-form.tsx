"use client";

import { Title } from "@/components/ui/lit";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ApiFailure, getSession, googleUrl, sendCode, signInIsOn, signInWithCode, syncProgress } from "@/lib/ui/api";
import { href } from "@/lib/ui/i18n";
import { motionAllowed } from "@/lib/ui/motion";
import type { Locale, SessionResponse } from "@/lib/contracts";
import "./account.css";
import { LessonPath } from "./lesson-path";

/** The picture on this page is an example: fourteen lessons done, forty in all. */
const EXAMPLE = Array.from({ length: 40 }, (_, i) => i < 14);

const copy = {
  en: {
    email: "Email",
    hint: "We send a 6-digit code. There is no password to remember.",
    adult: "I am 18 or older.",
    privacy: "I accept the privacy policy, and my email and progress being stored.",
    send: "Email me a code",
    or: "or",
    google: "Sign in with Google",
    badEmail: "Write your full email, like name@example.com",
    off: "Sign-in is not switched on yet. Your progress is already saved on this phone, so nothing is lost.",
    sent: (e: string) => `We sent a code to ${e}. It works for 10 minutes. Check spam too.`,
    code: "6-digit code",
    secret: "Never share this code. We will never ask you for it.",
    signIn: "Sign in",
    again: "Send a new code",
    change: "Use another email",
    badCode: "Write all 6 digits.",
    CONSENT_REQUIRED: "A new account needs both boxes ticked. Tick them, then ask for a new code.",
    SWITCHED_OFF: "New accounts are paused for now. If you already have an account, you can still sign in.",
    INVALID_CODE: "That code is wrong or too old. Check it, or ask for a new one.",
    RATE_LIMITED: (m: number) => `Too many tries. Wait about ${m} ${m === 1 ? "minute" : "minutes"}, then try again.`,
    EMAIL_UNAVAILABLE: "We could not send the email right now. Try again in a few minutes.",
    failed: "That did not work. Check your internet and try again.",
    googleCancelled: "You cancelled Google sign-in. Nothing was saved.",
    googleConsent: "A new account needs both boxes ticked. Tick them, then try Google again.",
    googleFailed: "Google sign-in did not work. Please try again.",
    working: "One moment",
    title: "Stop anywhere. Carry on from there.",
    text: "40 short trading lessons, one line each. The lit ones are done.",
    first: "Lesson 1",
    last: "Lesson 40",
    seat: "Example: carry on here",
    lit: "Welcome back",
    panel: "Sign in or join",
    panelText: "Free. We remember your lessons and trades on every phone and computer.",
    ticks: "For a new account, tick both",
    privacyPage: "Privacy page",
    panelCode: "Check your email",
    welcome: "You're in.",
    welcomeText: "Taking you to where you left off.",
  },
  hinglish: {
    email: "Email",
    hint: "Hum 6 digit ka code bhejenge. Koi password yaad nahi rakhna.",
    adult: "Meri umar 18 ya usse zyada hai.",
    privacy: "Mujhe privacy policy manzoor hai, aur mera email aur progress save karna theek hai.",
    send: "Email par code bhejo",
    or: "ya",
    google: "Sign in with Google",
    badEmail: "Poora email likho, jaise name@example.com",
    off: "Sign-in abhi chalu nahi hua hai. Aapki progress isi phone par save hai, kuch nahi jaayega.",
    sent: (e: string) => `${e} par code bhej diya. 10 minute tak chalega. Spam bhi dekh lena.`,
    code: "6 digit ka code",
    secret: "Yeh code kisi ko mat batao. Hum kabhi nahi maangenge.",
    signIn: "Sign in karo",
    again: "Naya code bhejo",
    change: "Doosra email use karo",
    badCode: "Poore 6 digit likho.",
    CONSENT_REQUIRED: "Naye account ke liye dono box tick karne honge. Tick karo, phir naya code mangwao.",
    SWITCHED_OFF: "Naye account abhi ruke hue hain. Account pehle se hai to sign in ab bhi hoga.",
    INVALID_CODE: "Code galat hai ya purana ho gaya. Phir se dekho, ya naya code mangwao.",
    RATE_LIMITED: (m: number) => `Bahut baar try ho gaya. Lagbhag ${m} minute ruko, phir try karo.`,
    EMAIL_UNAVAILABLE: "Abhi email nahi bhej paaye. Kuch minute baad try karo.",
    failed: "Nahi hua. Internet check karo aur phir se try karo.",
    googleCancelled: "Aapne Google sign-in cancel kar diya. Kuch save nahi hua.",
    googleConsent: "Naye account ke liye dono box tick karne honge. Tick karo, phir Google try karo.",
    googleFailed: "Google sign-in nahi hua. Phir se try karo.",
    working: "Ek second",
    title: "Kahin bhi ruko. Wahin se shuru karo.",
    text: "Trading ke 40 chhote lessons, har line ek. Jo jal rahi hain, woh ho gaye.",
    first: "Lesson 1",
    last: "Lesson 40",
    seat: "Example: yahan se aage",
    lit: "Aap aa gaye",
    panel: "Sign in ya naya account",
    panelText: "Free hai. Aapke lessons aur trades har phone aur computer par yaad rehte hain.",
    ticks: "Naye account ke liye dono tick karo",
    privacyPage: "Privacy page",
    panelCode: "Apna email dekho",
    welcome: "Aap andar ho.",
    welcomeText: "Jahan chhoda tha, wahin le ja rahe hain.",
  },
};

/** Only a path on this site, so a link can never send someone elsewhere after signing in. */
function nextPath(locale: Locale): string {
  const fallback = href(locale, "/account");
  const next = new URL(window.location.href).searchParams.get("next");
  if (!next?.startsWith("/") || !URL.canParse(next, window.location.origin)) return fallback;
  const url = new URL(next, window.location.origin);
  return url.origin === window.location.origin && !url.pathname.startsWith("/api/") ? url.pathname + url.search + url.hash : fallback;
}

type Note = { text: string; error: boolean } | null;

export function SignInForm({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const router = useRouter();
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [step, setStep] = useState<"email" | "code">("email");
  const [adult, setAdult] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [lit, setLit] = useState(false);
  const codeBox = useRef<HTMLInputElement>(null);
  const consents = { ageConfirmed: adult, privacyAccepted: privacy };

  useEffect(() => {
    let gone = false;
    // Google sends people back here with ?error=... when it did not work.
    const url = new URL(window.location.href);
    const error = url.searchParams.get("error");
    getSession().then(
      (s) => {
        if (gone) return;
        setSession(s);
        if (s.signedIn) {
          // Back from Google, or already signed in: go where they were heading.
          void syncProgress(locale);
          router.replace(nextPath(locale));
        } else if (error) {
          setNote({ text: error === "access_denied" ? t.googleCancelled : error === "CONSENT_REQUIRED" ? t.googleConsent : error === "SWITCHED_OFF" ? t.SWITCHED_OFF : t.googleFailed, error: true });
          url.searchParams.delete("error");
          window.history.replaceState(null, "", url.pathname + url.search);
        }
      },
      // The email form is still worth showing; sending will report the problem.
      () => !gone && setSession({ signedIn: false, signInMethods: ["email"] }),
    );
    return () => {
      gone = true;
    };
  }, [locale, t, router]);

  useEffect(() => {
    if (step === "code") codeBox.current?.focus({ preventScroll: true });
    // On a phone the candle is above the form: bring it back into view when something happens to it.
    if (step === "code" || lit) window.scrollTo({ top: 0, behavior: motionAllowed() ? "smooth" : "auto" });
  }, [step, lit]);

  const explain = (e: unknown): string => {
    if (!(e instanceof ApiFailure)) return t.failed;
    if (e.code === "RATE_LIMITED") return t.RATE_LIMITED(Math.max(1, Math.ceil((e.retryAfter ?? 60) / 60)));
    if (e.code === "CONSENT_REQUIRED" || e.code === "INVALID_CODE" || e.code === "EMAIL_UNAVAILABLE" || e.code === "SWITCHED_OFF") return t[e.code];
    return t.failed;
  };

  /** Runs one request at a time and turns any refusal into a sentence. */
  const attempt = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      await work();
    } catch (e) {
      setNote({ text: explain(e), error: true });
      // This code is no good for a second try: empty places, ready for the next one.
      if (e instanceof ApiFailure && (e.code === "CONSENT_REQUIRED" || e.code === "INVALID_CODE")) {
        setCode("");
        codeBox.current?.focus({ preventScroll: true });
      }
    }
    setBusy(false);
  };

  const requestCode = () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setNote({ text: t.badEmail, error: true });
    if (!signInIsOn) return setNote({ text: t.off, error: false });
    void attempt(async () => {
      await sendCode(email.trim());
      setCode("");
      setStep("code");
      // The first time, the same sentence stands above the code. A second code needs a fresh answer.
      if (step === "code") setNote({ text: t.sent(email.trim()), error: false });
    });
  };

  const enterCode = (digits: string) =>
    void attempt(async () => {
      await signInWithCode(email.trim(), digits, consents);
      setLit(true);
      // The candle burns while the account is being read, so the welcome costs almost no time.
      await Promise.all([getSession().then(() => syncProgress(locale)), new Promise((r) => setTimeout(r, motionAllowed() ? 1100 : 0))]);
      router.replace(nextPath(locale));
    });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step === "email") return requestCode();
    if (!/^\d{6}$/.test(code)) return setNote({ text: t.badCode, error: true });
    enterCode(code);
  };
  const typeCode = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    // The sixth digit is enough. Not without both ticks: a new account would lose its code.
    if (digits.length === 6 && code.length < 6 && adult && privacy && !busy) enterCode(digits);
  };

  const google = () =>
    void attempt(async () => {
      const here = `${window.location.pathname}?next=${encodeURIComponent(nextPath(locale))}`;
      window.location.assign(await googleUrl(here, consents));
    });

  // Off only while the site sends no email; Google is then the one way in.
  const byEmail = session?.signInMethods.includes("email") ?? true;
  const inside = lit || session?.signedIn === true;
  const emailFine = /^\S+@\S+\.\S+$/.test(email.trim());
  const fill = step === "code" ? 0.5 + code.length * 0.07 : (adult ? 0.12 : 0) + (privacy ? 0.12 : 0) + (emailFine ? 0.16 : 0);

  const ticks = (
    <fieldset>
      <legend className="font-semibold text-gold">{t.ticks}</legend>
      <div className="mt-1">
        {[
          [t.adult, adult, setAdult] as const,
          [t.privacy, privacy, setPrivacy] as const,
        ].map(([label, value, set]) => (
          <label key={label} className="tick">
            <input type="checkbox" className="size-6 shrink-0 accent-gold" checked={value} onChange={(e) => set(e.target.checked)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <Link className="link ml-9 inline-flex min-h-11 items-center" href={href(locale, "/privacy")}>
        {t.privacyPage}
      </Link>
    </fieldset>
  );

  const answer = (
    <p id="form-note" role="status" className={`min-h-7 font-semibold ${note?.error ? "text-[var(--down-text)]" : ""}`}>
      {busy ? t.working : note?.text}
    </p>
  );

  return (
    <div className="gate" data-room="academy">
      <LessonPath side="left" done={EXAMPLE} next={14} heat={fill} run={inside} first={t.first} last={t.last} here={inside ? t.lit : t.seat} />
      <div className="shell gate-in">
        <div className="gate-words">
          <h1 className="gate-title"><Title>{t.title}</Title></h1>
          <p className="mt-2 max-w-[34ch] lg:mt-6 lg:text-xl [text-shadow:0_0_12px_var(--night),0_0_4px_var(--night)]">{t.text}</p>
        </div>
        <div className="gate-panel">
          {inside ? (
            <div role="status" className="arrive min-h-72 py-10">
              <h2><Title>{t.welcome}</Title></h2>
              <p className="lead mt-4">{t.welcomeText}</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h2 className="part-title">{step === "email" ? t.panel : t.panelCode}</h2>
              {step === "email" ? (
                <div className="mt-1.5 grid gap-4">
                  <p className="text-muted">{t.panelText}</p>
                  {ticks}
                  {/* Until the session reply arrives, an invisible button holds the space so the form does not jump. */}
                  {(session ? session.signInMethods.includes("google") : signInIsOn) && (
                    <div className={session ? "grid gap-4" : "invisible grid gap-4"}>
                      {/* Google's own button artwork. Its rules forbid recolouring or stretching it. */}
                      <button type="button" onClick={google} disabled={busy} className="justify-self-start rounded-md">
                        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed 14 KB file needs no resizing */}
                        <img src="/google-sign-in.png" alt={t.google} width={234} height={52} />
                      </button>
                      {byEmail && <p className="or-line">{t.or}</p>}
                    </div>
                  )}
                  {byEmail && (
                    <div>
                      <label htmlFor="email" className="block font-semibold">
                        {t.email}
                      </label>
                      <input
                        id="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        className="field mt-1.5"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-describedby="email-hint form-note"
                        aria-invalid={note?.text === t.badEmail}
                      />
                      <p id="email-hint" className="mt-1.5 text-base text-muted">
                        {t.hint}
                      </p>
                    </div>
                  )}
                  {byEmail && (
                    <button type="submit" className="btn btn-solid" disabled={busy}>
                      {t.send}
                    </button>
                  )}
                  {answer}
                </div>
              ) : (
                <div className="arrive mt-2 grid gap-4">
                  <p id="code-sent" className="break-words">
                    {t.sent(email.trim())}
                  </p>
                  <div>
                    <label htmlFor="code" className="block font-semibold">
                      {t.code}
                    </label>
                    <div className="code-box">
                      <input
                        ref={codeBox}
                        id="code"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={code}
                        onChange={(e) => typeCode(e.target.value)}
                        // The digits are drawn below, so the writing mark always belongs at the end.
                        onSelect={(e) => e.currentTarget.selectionStart === e.currentTarget.selectionEnd && e.currentTarget.setSelectionRange(6, 6)}
                        aria-describedby="code-sent code-hint form-note"
                      />
                      <div aria-hidden className="code-cells">
                        {Array.from({ length: 6 }, (_, i) => (
                          <span key={i} className={i < code.length ? "full" : i === code.length ? "now" : ""}>
                            <b>{code[i]}</b>
                          </span>
                        ))}
                      </div>
                    </div>
                    <p id="code-hint" className="mt-2.5 text-base text-muted">
                      {t.secret}
                    </p>
                  </div>
                  <button type="submit" className="btn btn-solid" disabled={busy}>
                    {t.signIn}
                  </button>
                  {answer}
                  <div className="flex flex-wrap gap-x-8">
                    <button type="button" className="link min-h-11" disabled={busy} onClick={requestCode}>
                      {t.again}
                    </button>
                    <button
                      type="button"
                      className="link min-h-11"
                      onClick={() => {
                        setStep("email");
                        setNote(null);
                      }}
                    >
                      {t.change}
                    </button>
                  </div>
                  <div className="border-t border-rule pt-4">{ticks}</div>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
