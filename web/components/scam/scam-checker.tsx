"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/contracts";
import { scamKinds, scamQuestions, scamVerdict, type ScamAnswer, type ScamKind } from "@/lib/ui/scam";

const copy = {
  en: {
    pick: "What do you want to check?",
    yes: "Yes",
    no: "No",
    unsure: "Not sure",
    of: (i: number, n: number) => `Question ${i} of ${n}`,
    back: "Back",
    again: "Check something else",
    verdict: {
      stop: "Stop. This looks like a scam.",
      careful: "Be careful. There are warning signs.",
      unclear: "Not enough to tell yet.",
      none: "No warning sign in your answers.",
    },
    body: {
      stop: "Do not send money, do not pay any fee to “unlock” a withdrawal, and do not install anything they send.",
      careful: "Slow down. Do not send money until you have checked each point below yourself.",
      unclear: "Find out the points marked “not sure” before you go further.",
      none: "That does not prove it is safe. New scams copy honest ones, so start by checking a small withdrawal and never share secrets.",
    },
    found: "What you told us",
    check: "Find out first",
    help: "Already sent money?",
    helpBody: "Call the national cybercrime helpline as soon as you can. Keep screenshots, numbers and transaction IDs.",
    call: "Call 1930",
    report: "Report on cybercrime.gov.in",
    privacy: "Your answers stay on this phone. We do not save them.",
  },
  hinglish: {
    pick: "Kya check karna hai?",
    yes: "Haan",
    no: "Nahi",
    unsure: "Pata nahi",
    of: (i: number, n: number) => `Sawaal ${i} / ${n}`,
    back: "Peeche",
    again: "Kuch aur check karo",
    verdict: {
      stop: "Ruk jao. Yeh scam lag raha hai.",
      careful: "Sambhal ke. Warning signs hain.",
      unclear: "Abhi pakka nahi bol sakte.",
      none: "Aapke jawabon mein warning sign nahi mila.",
    },
    body: {
      stop: "Paisa mat bhejo. Withdrawal “unlock” karne ki koi fee mat do. Unka bheja hua kuch install mat karo.",
      careful: "Aaram se. Neeche wali har baat khud check karne tak paisa mat bhejo.",
      unclear: "Jahan “pata nahi” bola hai, pehle woh pata karo.",
      none: "Iska matlab yeh nahi ki safe hai. Naye scam asli jaise dikhte hain. Pehle chhota withdrawal karke dekho, aur secret kabhi share mat karo.",
    },
    found: "Aapne yeh bataya",
    check: "Pehle yeh pata karo",
    help: "Paisa bhej diya?",
    helpBody: "Jitni jaldi ho sake cybercrime helpline par call karo. Screenshots, numbers aur transaction ID sambhal ke rakho.",
    call: "1930 par call karo",
    report: "cybercrime.gov.in par report karo",
    privacy: "Aapke jawab isi phone par rehte hain. Hum save nahi karte.",
  },
};

export function ScamChecker({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [kind, setKind] = useState<ScamKind | null>(null);
  const [answers, setAnswers] = useState<Record<string, ScamAnswer>>({});
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) heading.current?.focus();
  }, [kind, step]);

  // The homepage links straight to one kind, for example /scam-check#app.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (scamKinds.some((k) => k.id === hash)) queueMicrotask(() => setKind(hash as ScamKind));
  }, []);

  const reset = () => {
    started.current = true;
    setKind(null);
    setAnswers({});
    setStep(0);
  };

  if (!kind) {
    return (
      <div>
        <h2 ref={heading} tabIndex={-1} className="outline-none">
          {t.pick}
        </h2>
        <ul className="mt-5 grid gap-3 md:grid-cols-3">
          {scamKinds.map((k) => (
            <li key={k.id}>
              <button
                type="button"
                className="btn btn-solid min-h-20 w-full text-xl"
                onClick={() => {
                  started.current = true;
                  setKind(k.id);
                }}
              >
                {k.label[locale]}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-base text-muted">{t.privacy}</p>
      </div>
    );
  }

  const list = scamQuestions.filter((q) => q.kinds.includes(kind));
  const q = list[step];

  if (q) {
    const answer = (a: ScamAnswer) => {
      started.current = true;
      setAnswers((x) => ({ ...x, [q.id]: a }));
      setStep(step + 1);
    };
    return (
      <div className="max-w-2xl">
        <p className="num text-base font-semibold text-muted">{t.of(step + 1, list.length)}</p>
        <div className="mt-2 flex gap-1.5" aria-hidden="true">
          {list.map((x, i) => (
            <span key={x.id} className={`h-2 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-rule"}`} />
          ))}
        </div>
        <h2 ref={heading} tabIndex={-1} className="mt-6 min-h-[8.5rem] text-3xl outline-none sm:min-h-24">
          {q.ask[locale]}
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" className="btn btn-line min-h-16 text-xl" onClick={() => answer("yes")}>
            {t.yes}
          </button>
          <button type="button" className="btn btn-line min-h-16 text-xl" onClick={() => answer("no")}>
            {t.no}
          </button>
          <button type="button" className="btn btn-line col-span-2" onClick={() => answer("unsure")}>
            {t.unsure}
          </button>
        </div>
        <button type="button" className="link mt-4 min-h-11" onClick={() => (step ? setStep(step - 1) : reset())}>
          {t.back}
        </button>
      </div>
    );
  }

  const verdict = scamVerdict(kind, answers);
  const groups = [
    { title: t.found, items: list.filter((x) => answers[x.id] === "yes") },
    { title: t.check, items: list.filter((x) => answers[x.id] === "unsure") },
  ].filter((g) => g.items.length);

  return (
    <div>
      <div className={`rounded-md p-5 md:p-8 ${verdict === "stop" ? "floor" : "border-2 border-current"}`}>
        <h2 ref={heading} tabIndex={-1} className="outline-none">
          {t.verdict[verdict]}
        </h2>
        <p className="mt-3 max-w-[56ch] text-lg">{t.body[verdict]}</p>
      </div>
      {groups.map((g) => (
        <section key={g.title} className="mt-8">
          <h3>{g.title}</h3>
          <ul className="mt-3 grid gap-4">
            {g.items.map((x) => (
              <li key={x.id} className="max-w-[62ch]">
                <p className="font-bold">{x.ask[locale]}</p>
                <p>{x.why[locale]}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="mt-8 border-t border-rule pt-6">
        <h3>{t.help}</h3>
        <p className="mt-2 max-w-[56ch]">{t.helpBody}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a className="btn btn-solid" href="tel:1930">
            {t.call}
          </a>
          <a className="btn btn-line" href="https://cybercrime.gov.in" rel="noreferrer">
            {t.report}
          </a>
        </div>
      </section>
      <button type="button" className="link mt-6 min-h-11" onClick={reset}>
        {t.again}
      </button>
    </div>
  );
}
