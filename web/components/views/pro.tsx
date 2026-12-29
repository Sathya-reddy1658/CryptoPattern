import Link from "next/link";
import { BigTitle } from "@/components/home/lower/big-title";
import { Gate } from "@/components/pro/gate";
import { JournalRoom, WeekSheet } from "@/components/pro/journal-room";
import { LessonDeck } from "@/components/pro/lesson-deck";
import { NotForPro, Plans, Waitlist } from "@/components/pro/parts";
import { Phone } from "@/components/pro/phone";
import { ReplayRoom } from "@/components/pro/replay-room";
import { Scan } from "@/components/pro/scan";
import { ChartKey } from "@/components/scenes/terms";
import { brand } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { boardCopy } from "@/lib/ui/board-copy";
import { proCopy } from "@/lib/ui/copy";
import { lessonHref, levels } from "@/lib/ui/course";
import { exampleSignal } from "@/lib/ui/example-signal";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { planCopy, planNumbers, withPlan } from "@/lib/ui/plan-copy";
import "@/components/scenes/poster.css";
import "@/components/pro/pro.css";

const words = {
  en: {
    member: "Member",
    have: "You have PRO. Everything below is open for you.",
    account: "Your account",
    undecided: "Not decided yet. The answer will be here before PRO goes on sale.",
    switch: "Email me about signals",
    quiet: "Quiet. The board still updates on the site.",
    reason: "Sharp rise, then a tidy pullback. Entry sits above the flag, stop below it.",
    level: "Level {n}",
    title: "See every signal, not just a few.",
    more: "What do I get?",
    plain: ["A signal is our plan for one trade: when to buy a coin, and when to sell it.", "PRO is a paid membership. It shows every signal that is still running, in full. Write down your own trades, and it shows which mistake costs you most."],
    facts: {
      wait: ["New to trading? You don't need it yet", "Start with the {n} free lessons in the Academy."],
      free: ["Stays free", "The lessons, 45 chart patterns explained, and every finished signal, win or lose."],
      sale: ["Not on sale yet", "We email you once, when it opens."],
    },
    signs: ["Every open signal: where to get in, where to get out, and why", "The top two lesson levels: for when you know the basics", "An email: when a signal opens, hits a target or closes", "A journal with no limit: it shows your costliest mistake"],
    titles: { alerts: "Get an email when a signal changes", journal: "Your costliest mistake", weekly: "Your week, on one page" },
    go: { signals: "Open the board", alerts: "Set your emails", replay: "Open Market replay", journal: "Open your journal", weekly: "Open your weekly review" },
  },
  hinglish: {
    member: "Member",
    have: "Tumhare paas PRO hai. Neeche sab khula hai.",
    account: "Tumhara account",
    undecided: "Abhi tay nahi hua. PRO bikne se pehle jawab yahin hoga.",
    switch: "Signals ke email bhejo",
    quiet: "Shaanti. Site par board phir bhi update hota rahega.",
    reason: "Tez chadhai, phir saaf sa pullback. Entry flag ke upar, stop uske neeche.",
    level: "Level {n}",
    title: "Saare signal dekho, sirf thode nahi.",
    more: "Kya milega?",
    plain: ["Signal matlab ek trade ka plan: coin kab kharidna hai, kab bechna hai.", "PRO ek paid membership hai. Isme har chalta hua signal poora dikhta hai. Apne trade likho, to yeh dikhata hai kaunsi galti sabse mehngi hai."],
    facts: {
      wait: ["Naye ho? Abhi iski zaroorat nahi", "Pehle Academy ke {n} free lessons karo."],
      free: ["Free hi rahega", "Lessons, 45 chart pattern samjhaye hue, aur har purana signal, fayda ho ya nuksaan."],
      sale: ["Abhi bik nahi raha", "Khulte hi ek email aayega."],
    },
    signs: ["Har open signal: kahan shuru, kahan bahar, aur kyun", "Upar ke do lesson level: jab basics aa jayein", "Email: signal khule, target lage ya band ho", "Journal bina limit ke: sabse mehngi galti dikhata hai"],
    titles: { alerts: "Signal mein kuch ho, to email aaye", journal: "Tumhari sabse mehngi galti", weekly: "Tumhara hafta, ek panne par" },
    go: { signals: "Board kholo", alerts: "Email set karo", replay: "Market replay kholo", journal: "Apna journal kholo", weekly: "Hafte ka review kholo" },
  },
};

export function ProView({ locale }: { locale: Locale }) {
  const p = proCopy[locale];
  const w = words[locale];
  const plans = planCopy(locale);
  const board = boardCopy(locale);
  const label = homeCopy[locale].common.exampleLabel;
  const [free, pro] = p.plans;
  // "The same", as the paper trading row says it.
  const same = p.whenReady.find((f) => f.feature === "paperTrading")?.row[2];
  const section = (feature: string) => plans.sections.find((s) => s.feature === feature);
  const [replay, weekly, assistant] = [section("marketReplay"), section("weeklyReview"), section("assistant")];
  /** Members get the real thing next to each example. */
  const member = (to: string, text: string) => (
    <NotForPro
      instead={
        <Link href={href(locale, to)} className="btn btn-line mt-6">
          {text}
        </Link>
      }
    >
      {null}
    </NotForPro>
  );
  const deck = levels
    .filter((l) => l.access === "pro")
    .flatMap((l) =>
      l.lessons.map((x) => ({
        slug: x.slug,
        order: x.order,
        level: w.level.replace("{n}", String(l.level)),
        title: x.title[locale],
        opening: x.opening?.[locale] ?? x.promise[locale],
        inside: x.inside?.[locale] ?? [],
        href: lessonHref(locale, x.slug),
      })),
    );
  const lessons = levels.filter((l) => l.access !== "pro").reduce((n, l) => n + l.lessons.length, 0);
  // Three answers before anything else: who can wait, what stays free, and that nothing is for sale yet.
  const facts = (
    <dl className="gate-facts num">
      <NotForPro>
        <div>
          <dt>{w.facts.wait[0]}</dt>
          <dd>
            <Link href={href(locale, "/academy")} className="link">
              {w.facts.wait[1].replace("{n}", String(lessons))}
            </Link>
          </dd>
        </div>
      </NotForPro>
      <div>
        <dt>{w.facts.free[0]}</dt>
        <dd>{w.facts.free[1]}</dd>
      </div>
      <NotForPro>
        <div>
          <dt>{w.facts.sale[0]}</dt>
          <dd>{w.facts.sale[1]}</dd>
        </div>
      </NotForPro>
    </dl>
  );
  return (
    <div data-room="pro" className="pro-page">
      <Gate signs={w.signs} facts={facts} card={{ name: p.hero.cardName, member: w.member, alt: p.hero.altText, brand: brand.name }} locale={locale}>
        <h1 className="big max-w-[12ch]">{w.title}</h1>
        {/* Two short paragraphs: one long one would count as the main content, and be late when the font arrives. */}
        {w.plain.map((x) => (
          <p key={x} className="lead mt-3 max-w-[42ch]">
            {x}
          </p>
        ))}
        <NotForPro
          instead={
            <div className="mt-8">
              <p className="text-xl font-semibold text-gold">{w.have}</p>
              <Link href={href(locale, "/account")} className="btn btn-solid mt-5">
                {w.account}
              </Link>
            </div>
          }
        >
          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
            <a href={p.hero.button.href} className="btn btn-solid">
              {p.hero.button.label}
            </a>
            <a href={p.hero.second.href} className="link inline-flex min-h-11 items-center">
              {w.more}
            </a>
          </div>
        </NotForPro>
      </Gate>

      <section id="inside" className="pro-inside">
        <div className="shell pb-16 pt-16 md:pb-20 md:pt-24">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-12 gap-y-3">
            <BigTitle id="views-title" text={p.slider.title} />
            <p className="lead">{p.slider.sub}</p>
          </div>
          <Scan signal={exampleSignal(w.reason)} copy={p.slider} board={board} />
          <div className="mt-5">
            <ChartKey side="long" locale={locale} />
          </div>
          <p className="mt-4 max-w-[66ch] text-muted">{p.slider.note}</p>
          {member("/signals", w.go.signals)}
        </div>
      </section>

      <section className="pro-post">
        <div className="shell py-16 md:py-20">
          <BigTitle id="alerts-title" text={w.titles.alerts} className="max-w-[13ch]" />
          <p className="lead mb-10 mt-4 max-w-[44ch]">{p.alerts.sub}</p>
          <Phone sample={p.alerts.sample} example={label} label={w.switch} quiet={w.quiet} locale={locale} />
          <p className="mt-8 max-w-[52ch] text-muted">{p.alerts.late}</p>
          {member("/account", w.go.alerts)}
        </div>
      </section>

      {replay && (
        <section className="pro-replay">
          <div className="mx-auto max-w-[74rem] px-5 pt-16 text-center md:pt-20">
            <BigTitle id="replay-title" text={replay.title} />
            <p className="lead mx-auto mt-5 max-w-[46ch]">{replay.sub}</p>
          </div>
          <div className="shell pb-16 pt-10 md:pb-20">
            <ReplayRoom locale={locale} example={label} />
            <ul className="mt-8 flex flex-wrap gap-x-10 gap-y-2 text-lg font-semibold">
              {replay.points.map((x) => (
                <li key={x} className="border-l-4 border-gold pl-3">
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-muted">{replay.note}</p>
            {member("/paper-trading/replay", w.go.replay)}
          </div>
        </section>
      )}

      <section className="pro-journal">
        <div className="shell grid items-center gap-x-16 gap-y-10 py-16 md:py-20 lg:grid-cols-[1fr_1.75fr]">
          <div>
            <BigTitle id="journal-title" text={w.titles.journal} />
            <p className="lead mt-4">{p.journal.sub}</p>
            <p className="mt-4 text-muted">{p.journal.keep}</p>
            {member("/journal", w.go.journal)}
          </div>
          <JournalRoom views={p.journal.views} example={p.journal.example} locale={locale} />
        </div>
      </section>

      {weekly && (
        <section className="pro-week">
          <div className="shell grid items-start gap-x-16 gap-y-10 py-16 md:py-20 lg:grid-cols-[1.5fr_1fr]">
            <WeekSheet points={weekly.points} note={weekly.note} example={p.journal.example} locale={locale} />
            <div className="max-lg:order-first lg:sticky lg:top-28">
              <BigTitle id="weekly-title" text={w.titles.weekly} />
              <p className="lead mt-4">{weekly.sub}</p>
              {member("/journal/weekly-review", w.go.weekly)}
            </div>
          </div>
        </section>
      )}

      <section className="pro-deck">
        <div className="shell pt-16 text-center md:pt-20">
          <BigTitle id="lessons-title" text={p.lessons.title} />
          <p className="lead mt-3">{p.lessons.sub}</p>
        </div>
        <LessonDeck lessons={deck} words={{ open: p.lessons.open, inside: p.lessons.inside, locked: p.lessons.locked }} locale={locale} />
        <p className="shell pb-16 text-lg md:pb-20">{p.lessons.freeFirst}</p>
      </section>

      {assistant && (
        <section className="shell grid items-center gap-x-16 gap-y-10 py-16 md:py-20 lg:grid-cols-2">
          <div>
            <BigTitle id="assistant-title" text={assistant.title} />
            <p className="lead mt-4">{assistant.sub}</p>
          </div>
          <div>
            {/* One small candle per question: the first few are free, all of them are PRO. */}
            <div aria-hidden className="questions">
              {Array.from({ length: planNumbers.proQuestions }, (_, i) => (
                <i key={i} className={i < planNumbers.freeQuestions ? "questions-free" : ""} />
              ))}
            </div>
            <p className="num mt-4 flex justify-between gap-6 text-lg font-bold">
              <span>
                {free.name} {planNumbers.freeQuestions}
              </span>
              <span className="text-gold">
                {pro.name} {planNumbers.proQuestions}
              </span>
            </p>
            <ul className="mt-6 grid gap-3 text-lg font-semibold">
              {assistant.points.map((x) => (
                <li key={x} className="border-l-4 border-gold pl-4">
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-muted">{assistant.note}</p>
          </div>
        </section>
      )}

      <section id="plans" className="pro-plans">
        <div className="shell py-16 md:py-20">
          <Plans
            free={{ ...free, features: plans.free, button: { label: free.button.label, href: href(locale, free.button.href) } }}
            pro={{ ...pro, features: plans.pro }}
            freePrice={free.price ?? "₹0"}
            prices={{ monthly: withPlan(pro.priceMonthly ?? ""), yearly: withPlan(pro.priceYearly ?? "") }}
            saves={withPlan(p.switch.saves)}
            words={p.switch}
          />
        </div>
      </section>

      <section id="compare" className="shell scroll-mt-20 py-16">
        <BigTitle id="table-title" text={p.table.title} />
        <table className="pro-table mt-10 w-full text-left max-md:block">
          <thead className="max-md:sr-only">
            <tr className="border-b border-gold/60 text-xl">
              <th className="w-1/3 py-4 pr-6">{p.table.feature}</th>
              <th className="py-4 pr-6">{free.name}</th>
              <th className="px-6 py-4 text-[#ffe08a]">{pro.name}</th>
            </tr>
          </thead>
          <tbody className="max-md:block">
            {plans.rows.map(([name, a, b]) => (
              <tr key={name} data-same={a === b || b === same} className="border-b border-rule align-top max-md:grid max-md:grid-cols-2 max-md:gap-x-5 max-md:py-5">
                <th scope="row" className="py-4 pr-6 font-semibold max-md:col-span-2 max-md:py-0 max-md:text-xl">
                  {name}
                </th>
                <td className="py-4 pr-6 text-muted max-md:pb-0 max-md:pt-2">
                  <span className="block text-base md:hidden">{free.name}</span>
                  {a}
                </td>
                <td className="bg-gold/[0.07] px-6 py-4 max-md:mt-2 max-md:px-3 max-md:py-2">
                  <span className="block text-base text-[#ffe08a] md:hidden">{pro.name}</span>
                  {b}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="pro-honest">
        <div className="shell band grid gap-x-16 gap-y-12 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <BigTitle id="honest-title" text={p.honest.title} className="max-w-[11ch]" />
            <ol className="mt-8 grid gap-5">
              {p.honest.items.map((x, i) => (
                <li key={x} className="flex gap-5 text-xl md:text-2xl">
                  <span className="display num w-8 shrink-0 text-3xl text-gold">{i + 1}</span>
                  {x}
                </li>
              ))}
            </ol>
          </div>
          <div className="self-end border-t border-gold pt-5">
            <h3 className="text-3xl">{p.safety.title}</h3>
            <p className="mt-3">{p.safety.text}</p>
          </div>
        </div>
      </section>

      <section className="shell band grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.6fr]">
        <BigTitle id="faq-title" text={p.faq.title} />
        <div className="border-t border-rule">
          {plans.faq.map((f) => (
            <details key={f.id} className="group border-b border-rule">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-5 py-3 text-xl font-semibold">
                {f.q}
                <span aria-hidden className="text-3xl leading-none text-gold transition-transform duration-200 group-open:rotate-45">
                  +
                </span>
              </summary>
              {/* Answers only the owner can give are marked in the copy. Until then we say so. */}
              <p className="max-w-[62ch] pb-5">{f.a.includes("[OWNER") ? w.undecided : f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <NotForPro>
        <section id="waitlist" className="scroll-mt-20 bg-[radial-gradient(60rem_30rem_at_80%_100%,rgb(255_190_60/0.22),transparent_70%)]">
          <div className="shell band">
            <div className="mb-12 grid items-end gap-x-16 gap-y-4 lg:grid-cols-[1.15fr_1fr]">
              <BigTitle id="waitlist-title" text={p.waitlist.title} />
              <div>
                <p className="lead max-w-[36ch]">{p.waitlist.text}</p>
                <p className="num mt-2 text-muted">
                  ₹{planNumbers.monthly} / ₹{planNumbers.yearly}
                </p>
              </div>
            </div>
            <Waitlist copy={p.waitlist} locale={locale} name={p.hero.cardName} brand={brand.name} />
          </div>
        </section>
      </NotForPro>
    </div>
  );
}
