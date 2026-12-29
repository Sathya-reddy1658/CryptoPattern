"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { ApiFailure, deleteAccount, getSession, googleUrl, sendCode, signInIsOn, signInWithCode, signOut, syncProgress } from "@/lib/ui/api";
import type { SessionResponse } from "@/lib/ui/backend-types";
import type { Locale } from "@/lib/contracts";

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
    INVALID_CODE: "That code is wrong or too old. Check it, or ask for a new one.",
    RATE_LIMITED: (m: number) => `Too many tries. Wait about ${m} ${m === 1 ? "minute" : "minutes"}, then try again.`,
    EMAIL_UNAVAILABLE: "We could not send the email right now. Try again in a few minutes.",
    failed: "That did not work. Check your internet and try again.",
    googleCancelled: "You cancelled Google sign-in. Nothing was saved.",
    googleConsent: "A new account needs both boxes ticked. Tick them, then try Google again.",
    googleFailed: "Google sign-in did not work. Please try again.",
    working: "One moment",
    inAs: "You are signed in as",
    saved: "Your lessons and streak are saved in this account.",
    out: "Sign out",
    outNote: "Signing out clears your progress from this phone. It stays in your account.",
    copyData: "Download my data",
    remove: "Delete my account",
    removeAsk: "This deletes your account, lessons, streak, quiz results and game scores. It cannot be undone.",
    removeYes: "Yes, delete everything",
    keep: "Keep my account",
    removed: "Your account is deleted.",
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
    INVALID_CODE: "Code galat hai ya purana ho gaya. Phir se dekho, ya naya code mangwao.",
    RATE_LIMITED: (m: number) => `Bahut baar try ho gaya. Lagbhag ${m} minute ruko, phir try karo.`,
    EMAIL_UNAVAILABLE: "Abhi email nahi bhej paaye. Kuch minute baad try karo.",
    failed: "Nahi hua. Internet check karo aur phir se try karo.",
    googleCancelled: "Aapne Google sign-in cancel kar diya. Kuch save nahi hua.",
    googleConsent: "Naye account ke liye dono box tick karne honge. Tick karo, phir Google try karo.",
    googleFailed: "Google sign-in nahi hua. Phir se try karo.",
    working: "Ek second",
    inAs: "Aap is email se sign in ho",
    saved: "Aapke lessons aur streak is account mein save hain.",
    out: "Sign out karo",
    outNote: "Sign out karne par is phone se progress hat jaayegi. Account mein rahegi.",
    copyData: "Mera data download karo",
    remove: "Mera account delete karo",
    removeAsk: "Isse account, lessons, streak, quiz results aur game score sab delete ho jaayega. Wapas nahi aayega.",
    removeYes: "Haan, sab delete karo",
    keep: "Account rehne do",
    removed: "Aapka account delete ho gaya.",
  },
};

type Note = { text: string; error: boolean } | null;

export function SignInForm({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const here = usePathname();
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [step, setStep] = useState<"email" | "code">("email");
  const [adult, setAdult] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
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
        if (s.signedIn) void syncProgress(locale);
        else if (error) {
          setNote({ text: error === "access_denied" ? t.googleCancelled : error === "CONSENT_REQUIRED" ? t.googleConsent : t.googleFailed, error: true });
          window.history.replaceState(null, "", url.pathname);
        }
      },
      // The email form is still worth showing; sending will report the problem.
      () => !gone && setSession({ signedIn: false, signInMethods: ["email"] }),
    );
    return () => {
      gone = true;
    };
  }, [locale, t]);

  useEffect(() => {
    if (step === "code") codeBox.current?.focus();
  }, [step]);

  const explain = (e: unknown): string => {
    if (!(e instanceof ApiFailure)) return t.failed;
    if (e.code === "RATE_LIMITED") return t.RATE_LIMITED(Math.max(1, Math.ceil((e.retryAfter ?? 60) / 60)));
    if (e.code === "CONSENT_REQUIRED" || e.code === "INVALID_CODE" || e.code === "EMAIL_UNAVAILABLE") return t[e.code];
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
      // The server has used this code up, so it is no good for a second try.
      if (e instanceof ApiFailure && e.code === "CONSENT_REQUIRED") setCode("");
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
      setNote({ text: t.sent(email.trim()), error: false });
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step === "email") return requestCode();
    if (!/^\d{6}$/.test(code)) return setNote({ text: t.badCode, error: true });
    void attempt(async () => {
      await signInWithCode(email.trim(), code, consents);
      await syncProgress(locale);
      setSession(await getSession());
      setStep("email");
      setCode("");
    });
  };

  const google = () =>
    void attempt(async () => {
      window.location.assign(await googleUrl(here, consents));
    });

  const status = (
    <p role="status" className={`min-h-14 font-semibold ${note?.error ? "text-down" : ""}`}>
      {busy ? t.working : note?.text}
    </p>
  );

  if (session?.signedIn) {
    return (
      <div className="grid max-w-md gap-5">
        <p className="text-lg">
          {t.inAs} <strong className="break-all">{session.email}</strong>. {t.saved}
        </p>
        <div>
          <button
            type="button"
            className="btn btn-solid"
            disabled={busy}
            onClick={() =>
              void attempt(async () => {
                await signOut();
                setSession({ signedIn: false, signInMethods: session.signInMethods });
              })
            }
          >
            {t.out}
          </button>
          <p className="mt-2 text-base text-muted">{t.outNote}</p>
        </div>
        <a className="link inline-flex min-h-11 items-center justify-self-start" href="/api/account/export" download="my-data.json">
          {t.copyData}
        </a>
        {removing ? (
          <div className="grid gap-3 rounded-md border-2 border-current p-5">
            <p className="font-semibold">{t.removeAsk}</p>
            <button
              type="button"
              className="btn btn-down"
              disabled={busy}
              onClick={() =>
                void attempt(async () => {
                  await deleteAccount();
                  setRemoving(false);
                  setSession({ signedIn: false, signInMethods: session.signInMethods });
                  setNote({ text: t.removed, error: false });
                })
              }
            >
              {t.removeYes}
            </button>
            <button type="button" className="btn btn-line" onClick={() => setRemoving(false)}>
              {t.keep}
            </button>
          </div>
        ) : (
          <button type="button" className="link min-h-11 justify-self-start" onClick={() => setRemoving(true)}>
            {t.remove}
          </button>
        )}
        {status}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid max-w-md gap-5">
      {[
        [t.adult, adult, setAdult] as const,
        [t.privacy, privacy, setPrivacy] as const,
      ].map(([label, value, set]) => (
        <label key={label} className="flex min-h-11 cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-[var(--p-accent)]" checked={value} onChange={(e) => set(e.target.checked)} />
          <span>{label}</span>
        </label>
      ))}

      {step === "email" ? (
        <>
          {/* Until the session reply arrives, an invisible button holds the space so the form does not jump. */}
          {(session ? session.signInMethods.includes("google") : signInIsOn) && (
            <div className={session ? "grid gap-5" : "invisible grid gap-5"}>
              {/* Google's own button artwork. Its rules forbid recolouring or stretching it. */}
              <button type="button" onClick={google} disabled={busy} className="justify-self-start rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element -- a fixed 14 KB file needs no resizing */}
                <img src="/google-sign-in.png" alt={t.google} width={234} height={52} />
              </button>
              <p className="text-muted">{t.or}</p>
            </div>
          )}
          <div>
            <label htmlFor="email" className="block font-bold">
              {t.email}
            </label>
            <input id="email" type="email" autoComplete="email" className="field mt-1.5" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="email-hint" />
            <p id="email-hint" className="mt-1.5 text-base text-muted">
              {t.hint}
            </p>
          </div>
          <button type="submit" className="btn btn-solid" disabled={busy}>
            {t.send}
          </button>
        </>
      ) : (
        <>
          <div>
            <label htmlFor="code" className="block font-bold">
              {t.code}
            </label>
            <input
              ref={codeBox}
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="field mt-1.5 text-3xl tracking-[0.3em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              aria-describedby="code-hint"
            />
            <p id="code-hint" className="mt-1.5 text-base text-muted">
              {t.secret}
            </p>
          </div>
          <button type="submit" className="btn btn-solid" disabled={busy}>
            {t.signIn}
          </button>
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
        </>
      )}
      {status}
    </form>
  );
}
