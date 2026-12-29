"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import en from "@/content/en/copy/assistant.json";
import hinglish from "@/content/hinglish/copy/assistant.json";
import type { AssistantAnswer, AssistantStatusResponse, AssistantTurn, Locale } from "@/lib/contracts";
import { ApiFailure } from "@/lib/ui/api";
import { acceptNotice, ask, assistantStatus } from "@/lib/ui/assistant";
import { paperLink } from "@/lib/paper/link";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { accountStore } from "@/lib/ui/store";
import { CandleFace } from "./candle";

const copy = { en, hinglish };
const MAX = 500;
const KEY = "cp.chat";

interface Turn {
  question: string;
  answer: AssistantAnswer;
}

/** Which suggestions fit the page. */
function pageKind(path: string): keyof typeof en.suggested {
  const p = path.replace(/^\/hinglish/, "") || "/";
  const [, first, second, third] = p.split("/");
  if (first === "academy") return !second ? "academy" : second === "patterns" ? "pattern" : second === "glossary" ? "glossary" : second === "guides" ? "guide" : third ? "academy" : "lesson";
  if (first === "signals") return second ? "signal" : "signals";
  if (first === "paper-trading") return "paperTrading";
  if (first === "results" || first === "tools" || first === "journal" || first === "pro") return first;
  return "home";
}

/** 0 for a guest. */
const owner = () => {
  const now = accountStore.get();
  return now.signedIn ? now.tag : 0;
};

/** The chat lives in this tab only. A guest's chat never shows up in an account, or the other way round. */
function savedChat(): Turn[] {
  try {
    const { tag, turns } = JSON.parse(sessionStorage.getItem(KEY) ?? "") as { tag: number; turns: Turn[] };
    return tag === owner() ? turns : [];
  } catch {
    return [];
  }
}

const heavy = (a: AssistantAnswer | undefined) => a?.topic === "heavy" || a?.topic === "loss" || a?.topic === "debt";

export function Panel({ locale, open, status, onStatus, focus, test, onClose }: { locale: Locale; test: boolean; open: boolean; status: AssistantStatusResponse; onStatus: (s: AssistantStatusResponse) => void; focus: string; onClose: () => void }) {
  const t = copy[locale];
  const path = usePathname();
  const { signedIn, tag } = accountStore.use();
  const who = signedIn ? tag : 0;
  const [turns, setTurns] = useState<Turn[]>(savedChat);
  const [text, setText] = useState("");
  const [asking, setAsking] = useState<{ question: string; soFar: string } | null>(null);
  const [waited, setWaited] = useState(0);
  const [problem, setProblem] = useState("");
  const [tooYoung, setTooYoung] = useState(false);
  const [about, setAbout] = useState(focus);
  const [hadChat] = useState(turns.length > 0);
  const chatOf = useRef(who);
  const box = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const stop = useRef<AbortController | null>(null);
  /** True after opening or asking: then the newest words come into view wherever the chat was. */
  const follow = useRef(true);

  useEffect(() => {
    if (!open) return;
    const start = setTimeout(() => {
      setAbout(focus);
      box.current?.focus();
    }, 60);
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => {
      clearTimeout(start);
      document.removeEventListener("keydown", key);
    };
  }, [open, focus, onClose]);

  useEffect(() => {
    try {
      if (turns.length) sessionStorage.setItem(KEY, JSON.stringify({ tag: chatOf.current, turns: turns.slice(-20) }));
      else sessionStorage.removeItem(KEY);
    } catch {
      // Private mode: the chat then lasts until the page closes.
    }
  }, [turns]);

  const clear = useCallback(() => {
    stop.current?.abort();
    setTurns([]);
    setAsking(null);
    setText("");
    setProblem("");
  }, []);
  useEffect(() => {
    window.addEventListener("cp:signed-out", clear);
    return () => window.removeEventListener("cp:signed-out", clear);
  }, [clear]);
  useEffect(() => {
    if (chatOf.current === who) return;
    chatOf.current = who;
    clear();
  }, [who, clear]);

  // Follow the answer as it grows, unless the reader has scrolled up.
  useEffect(() => {
    const el = log.current;
    if (el && (follow.current || el.scrollHeight - el.scrollTop - el.clientHeight < 320)) el.scrollTop = el.scrollHeight;
    follow.current = false;
  }, [turns, asking, open]);
  useEffect(() => {
    if (!asking) return;
    const tick = setInterval(() => setWaited((n) => n + 1), 3000);
    return () => clearInterval(tick);
  }, [asking]);

  const send = async (question: string, allowJournal = false) => {
    if (asking) return;
    if (question.trim().length < 2) return setProblem(t.input.empty);
    if (question.length > MAX) return setProblem(fill(t.input.tooLong, { max: MAX }));
    setProblem("");
    setWaited(0);
    follow.current = true;
    setAsking({ question, soFar: "" });
    const control = new AbortController();
    stop.current = control;
    const late = setTimeout(() => control.abort("slow"), 50_000);
    // A question answered with "may I read your journal?" is asked again, so it is not part of the history.
    const before = turns.filter((x) => x.answer.topic !== "journalConsent");
    const history: AssistantTurn[] = before.slice(-3).flatMap((x) => [
      { role: "user", text: x.question.slice(0, 1500) },
      { role: "assistant", text: x.answer.text.slice(0, 1500), ...(x.answer.fromJournal && { fromJournal: true }) },
    ]);
    try {
      const answer = await ask(
        { question: question.trim(), locale, page: path.slice(0, 200), ...(about && { focus: about }), ...(history.length && { history }), ...(allowJournal && { allowJournal }) },
        (soFar) => setAsking({ question, soFar }),
        control.signal,
      );
      if (control.signal.aborted) return;
      setTurns([...(allowJournal ? before : turns), { question, answer }]);
      onStatus({ ...status, usage: answer.usage });
      setText("");
      setAbout("");
    } catch (error) {
      if (control.signal.aborted && control.signal.reason !== "slow") return;
      // The question goes back into the box, so nothing has to be typed again.
      setText(question);
      if (error instanceof ApiFailure && error.code === "CONSENT_REQUIRED") {
        const fresh = await assistantStatus();
        if (fresh) onStatus(fresh);
      } else if (error instanceof ApiFailure && error.code === "RATE_LIMITED") setProblem(fill(t.limits.tooFast, { time: error.retryAfter ?? 60 }));
      else setProblem(control.signal.aborted ? t.errors.slow : navigator.onLine && error instanceof ApiFailure ? t.errors.failed : t.errors.offline);
    } finally {
      clearTimeout(late);
      if (stop.current === control) {
        stop.current = null;
        setAsking(null);
      }
    }
  };

  const agree = async () => {
    try {
      onStatus(await acceptNotice());
      setProblem("");
      setTimeout(() => box.current?.focus(), 60);
    } catch {
      setProblem(t.errors.failed);
    }
  };

  const last = turns.at(-1)?.answer;
  const suggestions = t.suggested[pageKind(path)];
  const { usage, consent } = status;
  const left = usage.left <= 0 ? "" : usage.left === 1 ? t.limits.lastOne : fill(t.limits.left, { left: usage.left });
  return (
    <section
      role="dialog"
      aria-label={t.button.aria}
      hidden={!open}
      data-lenis-prevent
      className="fixed inset-x-0 bottom-0 z-[60] flex h-[86dvh] flex-col bg-[#0e0f16] shadow-[inset_0_2px_0_var(--gold),0_-20px_80px_#000] [&[hidden]]:hidden sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[min(42rem,84dvh)] sm:w-[27rem] sm:shadow-[inset_0_2px_0_var(--gold),0_20px_90px_#000]"
    >
      <header className="flex items-center gap-3 border-b border-rule px-4 py-2">
        <CandleFace awake thinking={asking !== null} className="h-12 w-9" />
        <p className="display mr-auto text-xl">{turns.length === 0 && t.greeting.title}</p>
        {turns.length > 0 && (
          <button type="button" className="min-h-11 px-2 text-base font-semibold text-muted hover:text-fg" onClick={clear}>
            {t.privacy.clear}
          </button>
        )}
        <button type="button" className="min-h-11 px-2 font-semibold" onClick={onClose}>
          {t.button.close}
        </button>
      </header>
      {test && (
        <p className="bg-gold px-4 py-2 text-base font-bold text-black">{locale === "en" ? "Test answers. No AI is answering here." : "Test answer hain. Yahan koi AI jawaab nahi de raha."}</p>
      )}

      {consent.needed ? (
        <div className="flex-1 overflow-y-auto p-5">
          {tooYoung ? (
            <>
              <p className="text-lg">{t.first.under18}</p>
              <Link href={href(locale, t.limits.lessons.href)} onClick={onClose} className="btn btn-solid mt-6">
                {t.limits.lessons.label}
              </Link>
            </>
          ) : (
            <>
              <p className="text-lg">{t.first.text}</p>
              <p className="mt-4">{t.always.ai}</p>
              <Link href={href(locale, t.first.link.href)} onClick={onClose} className="link mt-2 inline-flex min-h-11 items-center">
                {t.first.link.label}
              </Link>
              {/* One tap says both: the notice was read, and the person is an adult. */}
              <div className="mt-6 grid gap-3">
                <button type="button" className="btn btn-solid" onClick={() => void agree()}>
                  {t.first.ok}
                </button>
                <button type="button" className="btn btn-line" onClick={() => setTooYoung(true)}>
                  {t.first.no}
                </button>
              </div>
              <p role="alert" className="mt-4 font-semibold text-gold">
                {problem}
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          <div ref={log} className="flex-1 overflow-y-auto overscroll-contain px-4 py-5">
            {turns.length === 0 && !asking && <p className="text-lg">{t.greeting.text}</p>}
            {hadChat && turns.length > 0 && <p className="mb-5 text-base text-muted">{t.greeting.returning}</p>}
            {turns.map((x, i) => (
              <div key={i} className="mb-7">
                <Asked text={x.question} />
                <Answer a={x.answer} t={t} locale={locale} signedIn={signedIn} onClose={onClose} />
                {x.answer.topic === "journalConsent" && i === turns.length - 1 && !asking && (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <button type="button" className="btn btn-line !px-3" onClick={() => void send(x.question, true)}>
                      {t.journalConsent.yes}
                    </button>
                    <button type="button" className="btn btn-line !px-3" onClick={() => setTurns([...turns.slice(0, -1), { ...x, answer: { ...x.answer, topic: null, text: t.journalConsent.declined } }])}>
                      {t.journalConsent.no}
                    </button>
                    <p className="col-span-2 text-base text-muted">{t.journalConsent.remember}</p>
                  </div>
                )}
              </div>
            ))}
            {asking && (
              <div>
                <Asked text={asking.question} />
                <p className="mt-3 whitespace-pre-line" aria-hidden={asking.soFar !== ""}>
                  {asking.soFar || <span className="text-muted">{t.thinking[Math.min(waited, t.thinking.length - 1)]}…</span>}
                </p>
              </div>
            )}
            {!asking && !heavy(last) && last?.topic !== "journalConsent" && (
              <ul className="mt-5 grid justify-items-start gap-2">
                {suggestions.map((s) => (
                  <li key={s}>
                    <button type="button" className="chip text-left" onClick={() => void send(s)}>
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {/* Read out once, when the answer is complete. */}
          <p role="status" className="sr-only">
            {asking ? t.thinking[0] : last?.text}
          </p>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void send(text);
            }}
            className="border-t border-rule px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3"
          >
            {about && (
              <p className="mb-2 flex items-start justify-between gap-3 border-l-2 border-gold pl-3 text-base text-muted">
                <span className="line-clamp-2">{about}</span>
                <button type="button" aria-label={t.button.close} className="min-h-6 px-1 text-fg" onClick={() => setAbout("")}>
                  ✕
                </button>
              </p>
            )}
            <p role="alert" className={`font-semibold text-gold ${problem ? "mb-2" : ""}`}>
              {problem}
            </p>
            <div className="flex items-end gap-2">
              <textarea
                ref={box}
                rows={2}
                aria-label={t.input.placeholder}
                placeholder={t.input.placeholder}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  void send(text);
                }}
                className="field resize-none !text-base"
              />
              {asking ? (
                <button type="button" className="btn btn-line !px-4" onClick={() => stop.current?.abort()}>
                  {t.button.stop}
                </button>
              ) : (
                <button type="submit" className="btn btn-solid !px-5">
                  {t.button.send}
                </button>
              )}
            </div>
            {!heavy(last) && (
              <p className="num mt-2 text-[0.875rem] leading-snug text-muted">
                {left && <span className="text-fg">{left}. </span>}
                {t.privacy.line}
              </p>
            )}
          </form>
        </>
      )}
    </section>
  );
}

function Asked({ text }: { text: string }) {
  return <p className="ml-8 whitespace-pre-line break-words bg-white/10 px-4 py-2.5 font-semibold">{text}</p>;
}

/** Plain text and links to our own pages. Nothing in an answer is ever treated as code. */
function Answer({ a, t, locale, signedIn, onClose }: { a: AssistantAnswer; t: typeof en; locale: Locale; signedIn: boolean; onClose: () => void }) {
  const safe = a.sources.filter((s) => /^\/(?!\/)/.test(s.path));
  const calls = a.calls.filter((c) => /^tel:[\d+]+$/.test(c.href));
  return (
    <div className="mt-3">
      {a.mode === "search" && a.reason === "off" && <p className="mb-1 font-semibold text-gold">{t.resting.title}</p>}
      {a.text.startsWith("Test answer") && <p className="tag-example mb-2 w-fit">{locale === "en" ? "Test answer" : "Test jawaab"}</p>}
      <p className="whitespace-pre-line break-words">{a.text}</p>
      {a.cutOff && <p className="mt-2 text-gold">{t.errors.partial}</p>}
      {calls.length > 0 && (
        <p className="mt-4 flex flex-wrap gap-3">
          {calls.map((c) => (
            <a key={c.href} href={c.href} className="btn btn-solid">
              {c.label}
            </a>
          ))}
        </p>
      )}
      {a.calculations.map((c, i) => (
        <div key={i} className="mt-4 border-l-2 border-gold pl-4">
          <dl className="num grid gap-1">
            {c.rows.map((r) => (
              <div key={r.label} className="flex justify-between gap-4">
                <dt className="text-muted">{r.label}</dt>
                <dd className="font-semibold">{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[0.875rem] text-muted">{t.always.sum}</p>
        </div>
      ))}
      {a.paperDraft && (
        <Link href={paperLink(locale, a.paperDraft)} onClick={() => window.innerWidth < 640 && onClose()} className="btn btn-line mt-4">
          {locale === "en" ? "Open in paper trading" : "Paper trading mein kholo"}
        </Link>
      )}
      {safe.length > 0 && (
        <div className="mt-3">
          {a.mode === "ai" && <p className="text-base text-muted">{t.always.source}</p>}
          <ul>
            {safe.map((s) => (
              <li key={s.path}>
                <Link href={s.path} onClick={() => window.innerWidth < 640 && onClose()} className="link inline-flex min-h-9 items-center text-base">
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {a.reason === "limit" && !signedIn && (
        <Link href={href(locale, t.limits.signIn.href)} onClick={onClose} className="btn btn-solid mt-4">
          {t.limits.signIn.label}
        </Link>
      )}
      {a.mode === "ai" && (
        <p className="mt-3 text-[0.875rem] leading-snug text-muted">
          {t.always.ai} {t.always.education}
        </p>
      )}
    </div>
  );
}
