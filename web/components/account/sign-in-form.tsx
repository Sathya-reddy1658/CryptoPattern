"use client";

import { useState, type FormEvent } from "react";
import type { Locale } from "@/lib/contracts";

const copy = {
  en: {
    email: "Email",
    hint: "We send a one-time link. There is no password to remember.",
    adult: "I am 18 or older.",
    privacy: "I have read the privacy page and agree to my email and progress being stored.",
    send: "Email me a link",
    google: "Continue with Google",
    need: "Tick both boxes first.",
    badEmail: "Write your full email, like name@example.com",
    off: "Sign-in is not switched on yet. Your progress is already saved on this phone, so nothing is lost.",
  },
  hinglish: {
    email: "Email",
    hint: "Hum ek baar chalne wala link bhejenge. Koi password yaad nahi rakhna.",
    adult: "Meri umar 18 ya usse zyada hai.",
    privacy: "Maine privacy page padh liya hai, aur mera email aur progress save karna theek hai.",
    send: "Mujhe link bhejo",
    google: "Google se aage badho",
    need: "Pehle dono box tick karo.",
    badEmail: "Poora email likho, jaise name@example.com",
    off: "Sign-in abhi chalu nahi hua hai. Aapki progress isi phone par save hai, kuch nahi jaayega.",
  },
};

/**
 * Screen only. The backend session connects a sign-in library here:
 * replace the body of `begin` with the real call for each method.
 */
export function SignInForm({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [adult, setAdult] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const begin = (method: "email" | "google") => {
    if (!adult || !privacy) return setMessage({ text: t.need, error: true });
    if (method === "email" && !/^\S+@\S+\.\S+$/.test(email)) return setMessage({ text: t.badEmail, error: true });
    setMessage({ text: t.off, error: false });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    begin("email");
  };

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
      <button type="button" className="btn btn-line" onClick={() => begin("google")}>
        {t.google}
      </button>
      <div>
        <label htmlFor="email" className="block font-bold">
          {t.email}
        </label>
        <input id="email" type="email" autoComplete="email" className="field mt-1.5" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="email-hint" />
        <p id="email-hint" className="mt-1.5 text-base text-muted">
          {t.hint}
        </p>
      </div>
      <button type="submit" className="btn btn-solid">
        {t.send}
      </button>
      <p role="status" className={`min-h-14 font-semibold ${message?.error ? "text-down" : ""}`}>
        {message?.text}
      </p>
    </form>
  );
}
