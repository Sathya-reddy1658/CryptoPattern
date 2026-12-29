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
import "./panel.css";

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

/** Words that belong to the panel's look. Everything the assistant says itself comes from the copy files. */
const own = {
  en: {
    newChat: "New chat",
    left: "{left} questions left today",
    leftOne: "1 question left today",
    used: "No AI questions left today. I can still find lessons for you.",
    test: "Test answers. No AI is answering here.",
    testAnswer: "Test answer",
    hello: "Hi. Three things first.",
    // The full notice, in three short parts. If one of them says something new, raise ASSISTANT_NOTICE_VERSION.
    notice: [
      ["Claude writes the answers", "Your question, this chat, matching lesson text and details of the page you're on go to Anthropic, the company behind Claude AI."],
      ["Keep private things out", "Don't type names, passwords or bank details."],
      ["I'm AI and I can be wrong", "Check anything that touches your money. For education, not financial advice."],
    ],
    footer: "AI can be wrong. For education, not financial advice.",
    paper: "Open in paper trading",
    kinds: { lesson: "Lesson", pattern: "Pattern", glossary: "Word", guide: "Guide", page: "Page" },
    drop: "Leave this out",
  },
  hinglish: {
    newChat: "Nayi chat",
    left: "Aaj {left} sawaal baaki",
    leftOne: "Aaj 1 sawaal baaki",
    used: "Aaj ke AI sawaal ho gaye. Lesson dhoondhna abhi bhi chalega.",
    test: "Test answer hain. Yahan koi AI jawaab nahi de raha.",
    testAnswer: "Test jawaab",
    hello: "Namaste. Pehle teen baatein.",
    notice: [
      ["Jawaab Claude likhta hai", "Tumhara sawaal, yeh chat, milta hua lesson aur is page ki detail Anthropic ko jaati hai, jo Claude AI banati hai."],
      ["Private cheezein mat likho", "Naam, password ya bank ki detail bilkul nahi."],
      ["Main AI hoon, galat ho sakta hoon", "Paise wali baat khud bhi check karo. Seekhne ke liye hai, financial advice nahi."],
    ],
    footer: "AI galat ho sakta hai. Seekhne ke liye, financial advice nahi.",
    paper: "Paper trading mein kholo",
    kinds: { lesson: "Lesson", pattern: "Pattern", glossary: "Shabd", guide: "Guide", page: "Page" },
    drop: "Yeh hatao",
  },
};
const noticeIcons = ["M4 12h14M12 5l7 7-7 7", "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3", "M12 4v10M12 18v2"];

/** Below this the panel is a sheet above the phone keys. */
const SHEET = 640;

/**
 * Keeps the sheet between the menu bar and an open keyboard. Phones do not shrink the page for the keyboard, they only
 * shrink the part that can be seen.
 */
function useKeyboard(open: boolean) {
  const [room, setRoom] = useState<{ bottom: number; height: number } | null>(null);
  useEffect(() => {
    const seen = window.visualViewport;
    if (!open || !seen) return;
    const fit = () => {
      const keyboard = window.innerHeight - seen.height - seen.offsetTop;
      // Zooming in also shrinks the visible part: that is not a keyboard.
      setRoom(window.innerWidth < SHEET && seen.scale < 1.05 && keyboard > 120 ? { bottom: keyboard, height: seen.height - 8 } : null);
    };
    fit();
    seen.addEventListener("resize", fit);
    seen.addEventListener("scroll", fit);
    return () => {
      seen.removeEventListener("resize", fit);
      seen.removeEventListener("scroll", fit);
    };
  }, [open]);
  return room;
}

export function Panel({
  locale,
  name,
  left: onLeft,
  open,
  status,
  onStatus,
  focus,
  test,
  onClose,
}: {
  locale: Locale;
  name: string;
  /** On paper trading the order panel is on the right, so this one opens on the left. */
  left: boolean;
  test: boolean;
  open: boolean;
  status: AssistantStatusResponse;
  onStatus: (s: AssistantStatusResponse) => void;
  focus: string;
  onClose: () => void;
}) {
  const w = own[locale];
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
  const [hadChat, setHadChat] = useState(turns.length > 0);
  const room = useKeyboard(open);
  const root = useRef<HTMLElement>(null);
  const chatOf = useRef(who);
  const box = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const stop = useRef<AbortController | null>(null);
  /** True after opening or asking, until the reader scrolls: the newest question stays at the top and its answer grows below it. */
  const follow = useRef(true);

  useEffect(() => {
    if (!open) return;
    const start = setTimeout(() => {
      setAbout(focus);
      // On a touch screen the keyboard would jump up and hide the greeting.
      if (box.current && window.matchMedia("(hover: hover) and (pointer: fine)").matches) box.current.focus();
      else root.current?.focus();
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
  // On a phone the sheet covers the page, so a new page closes it.
  const openedOn = useRef(path);
  useEffect(() => {
    if (openedOn.current === path) return;
    openedOn.current = path;
    if (open && window.innerWidth < SHEET) onClose();
  }, [path, open, onClose]);
  useEffect(() => {
    if (chatOf.current === who) return;
    chatOf.current = who;
    clear();
  }, [who, clear]);

  useEffect(() => {
    const el = log.current;
    const newest = el?.querySelector<HTMLElement>(".chat-turn:last-of-type");
    if (el && newest && follow.current) el.scrollTop = newest.offsetTop - 12;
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
  const asked = new Set(turns.map((x) => x.question));
  const suggestions = t.suggested[pageKind(path)].filter((s) => !asked.has(s));
  const { usage, consent } = status;
  const fresh = turns.length === 0 && !asking;
  const left = usage.left === 1 ? w.leftOne : fill(w.left, { left: usage.left });
  const calm = heavy(last);
  return (
    <>
      {open && <div aria-hidden className="chat-shade" onClick={onClose} />}
      <section
        ref={root}
        role="dialog"
        aria-label={name}
        tabIndex={-1}
        hidden={!open}
        data-lenis-prevent
        data-side={onLeft ? "left" : undefined}
        data-typing={room ? "" : undefined}
        className="chat"
        style={room ?? undefined}
      >
        <header className="chat-head">
          <CandleFace near thinking={asking !== null} className="h-11 w-8" />
          <div className="mr-auto min-w-0">
            <p className="display text-lg">{name}</p>
            {!consent.needed && !calm && <p className="chat-left num">{left}</p>}
          </div>
          {turns.length > 0 && (
            <button
              type="button"
              className="chat-new"
              onClick={() => {
                clear();
                setHadChat(false);
                box.current?.focus();
              }}
            >
              <Icon d="M12 5v14M5 12h14" />
              {w.newChat}
            </button>
          )}
          <button type="button" className="chat-close" aria-label={t.button.close} onClick={onClose}>
            <Icon d="M6 6l12 12M18 6 6 18" />
          </button>
        </header>
        {test && <p className="chat-test">{w.test}</p>}

        {consent.needed ? (
          <div className="chat-body">
            {tooYoung ? (
              <div className="my-auto">
                <p className="text-xl leading-snug">{t.first.under18}</p>
                <Link href={href(locale, t.limits.lessons.href)} onClick={onClose} className="btn btn-solid mt-6 w-full">
                  {t.limits.lessons.label}
                </Link>
              </div>
            ) : (
              <>
                <h2 className="chat-hello">{w.hello}</h2>
                <ul className="chat-notice">
                  {w.notice.map(([title, text], i) => (
                    <li key={title}>
                      <Icon d={noticeIcons[i]} />
                      <p>
                        <b>{title}</b>
                        {text}
                        {i === 0 && (
                          <>
                            {" "}
                            <Link href={href(locale, t.first.link.href)} onClick={onClose} className="link whitespace-nowrap">
                              {t.first.link.label}
                            </Link>
                          </>
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
                {/* One tap says both: the notice was read, and the person is an adult. */}
                <div className="mt-auto grid gap-2.5 pt-6">
                  <button type="button" className="btn btn-solid" onClick={() => void agree()}>
                    {t.first.ok}
                  </button>
                  <button type="button" className="btn btn-line" onClick={() => setTooYoung(true)}>
                    {t.first.no}
                  </button>
                </div>
                <Problem text={problem} />
              </>
            )}
          </div>
        ) : (
          <>
            <div ref={log} className="chat-body overscroll-contain" onWheel={() => (follow.current = false)} onTouchMove={() => (follow.current = false)}>
              {fresh && (
                <div className="my-auto">
                  <CandleFace near className="chat-face" />
                  <h2 className="chat-hello mt-4">{t.greeting.title}</h2>
                  <p className="mt-2 text-lg leading-snug">{t.greeting.text}</p>
                  <ul className="mt-6">
                    {suggestions.map((s) => (
                      <li key={s}>
                        <button type="button" className="chat-starter" onClick={() => void send(s)}>
                          {s}
                          <Icon d="M5 12h13M12 6l6 6-6 6" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {hadChat && turns.length > 0 && <p className="mb-5 text-base text-muted">{t.greeting.returning}</p>}
              {turns.map((x, i) => (
                <div key={i} className="chat-turn">
                  <p className="chat-asked">{x.question}</p>
                  <Answer a={x.answer} t={t} w={w} locale={locale} signedIn={signedIn} onClose={onClose} />
                  {x.answer.topic === "journalConsent" && i === turns.length - 1 && !asking && (
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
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
                <div className="chat-turn">
                  <p className="chat-asked">{asking.question}</p>
                  {asking.soFar ? (
                    <p className="chat-answer whitespace-pre-line" aria-hidden>
                      {asking.soFar}
                    </p>
                  ) : (
                    <p className="chat-thinking" aria-hidden>
                      <i />
                      <i />
                      <i />
                      <span>{t.thinking[Math.min(waited, t.thinking.length - 1)]}</span>
                    </p>
                  )}
                </div>
              )}
              {!fresh && !asking && !calm && last?.topic !== "journalConsent" && suggestions.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <li key={s}>
                      <button type="button" className="chat-again" onClick={() => void send(s)}>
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
              className="chat-foot"
            >
              <Problem text={problem} />
              {about && (
                <p className="chat-about">
                  <span className="line-clamp-2">{about}</span>
                  <button type="button" aria-label={w.drop} onClick={() => setAbout("")}>
                    <Icon d="M6 6l12 12M18 6 6 18" />
                  </button>
                </p>
              )}
              <div className="chat-composer">
                <textarea
                  ref={box}
                  rows={1}
                  enterKeyHint="send"
                  aria-label={t.input.placeholder}
                  placeholder={t.input.placeholder}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setProblem("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    void send(text);
                  }}
                />
                {asking ? (
                  <button type="button" aria-label={t.button.stop} onClick={() => stop.current?.abort()}>
                    <Icon d="M8 8h8v8H8z" />
                  </button>
                ) : (
                  <button type="submit" aria-label={t.button.send}>
                    <Icon d="M12 19V6M6 11l6-6 6 6" />
                  </button>
                )}
              </div>
              {!calm && (
                <p className="chat-note">
                  {usage.left <= 0 && <b>{w.used} </b>}
                  {fresh ? t.privacy.line : w.footer}
                </p>
              )}
            </form>
          </>
        )}
      </section>
    </>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="square">
      <path d={d} />
    </svg>
  );
}

/** Always in the page, so a screen reader hears it the moment it gets words. */
function Problem({ text }: { text: string }) {
  return (
    <p role="alert" className={text ? "chat-problem" : "sr-only"}>
      {text}
    </p>
  );
}

function kindOf(path: string): keyof (typeof own)["en"]["kinds"] {
  const [, first, second, third] = (path.replace(/^\/hinglish/, "").split(/[?#]/)[0] || "/").split("/");
  if (first !== "academy" || !second) return "page";
  if (second === "patterns") return third ? "pattern" : "page";
  if (second === "glossary") return third ? "glossary" : "page";
  if (second === "guides") return third ? "guide" : "page";
  return "lesson";
}

/** Plain text and links to our own pages. Nothing in an answer is ever treated as code. */
function Answer({ a, t, w, locale, signedIn, onClose }: { a: AssistantAnswer; t: typeof en; w: (typeof own)["en"]; locale: Locale; signedIn: boolean; onClose: () => void }) {
  const safe = a.sources.filter((s) => /^\/(?!\/)/.test(s.path));
  const calls = a.calls.filter((c) => /^tel:[\d+]+$/.test(c.href));
  return (
    <div className="chat-answer">
      {a.mode === "search" && a.reason === "off" && <p className="mb-1 font-semibold text-gold">{t.resting.title}</p>}
      {a.text.startsWith("Test answer") && <p className="tag tag-example mb-2">{w.testAnswer}</p>}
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
        <div key={i} className="chat-sum">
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
        <Link href={paperLink(locale, a.paperDraft)} onClick={() => window.innerWidth < SHEET && onClose()} className="btn btn-line mt-4">
          {w.paper}
        </Link>
      )}
      {safe.length > 0 && (
        <div className="mt-4">
          {a.mode === "ai" && <p className="mb-1.5 text-[0.9375rem] text-muted">{t.always.source}</p>}
          <ul className="grid gap-1.5">
            {safe.map((s) => (
              <li key={s.path}>
                <Link href={s.path} onClick={() => window.innerWidth < SHEET && onClose()} data-kind={kindOf(s.path)} className="chat-source">
                  <span>
                    <small>{w.kinds[kindOf(s.path)]}</small>
                    {s.title}
                  </span>
                  <Icon d="M5 12h13M12 6l6 6-6 6" />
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
    </div>
  );
}
