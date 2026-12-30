import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { Lock, MistakeStill, ReplayStill, TwoPlates } from "@/components/pro/glass";
import { NotForPro, PriceSwitch, Waitlist } from "@/components/pro/parts";
import type { Locale } from "@/lib/contracts";
import { proCopy } from "@/lib/ui/copy";
import { lessonHref, levels } from "@/lib/ui/course";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { planCopy, planNumbers, withPlan } from "@/lib/ui/plan-copy";
import "@/components/scenes/poster.css";
import "@/components/pro/pro.css";

const words = {
  en: {
    title: "See every signal, not just a few.",
    plain: "A signal is our plan for one trade: when to buy a coin, and when to sell it. PRO shows you every plan while the trade is still running.",
    price: "a month, or ₹{yearly} a year",
    sale: "Not on sale yet. We email you once, when it opens.",
    plates: "In Free most running plans are locked and a few are open. Prices in US dollars. Some trades lose: then the plan gives up at the red line.",
    have: "You have PRO. Everything below is open for you.",
    account: "Your account",
    replay: ["Trade a day that already happened", "This is Market replay: pick a past day. The next price stays hidden until you decide, and the money is pretend."],
    journal: ["Your costliest mistake", "Write down your trades. After a few weeks, your journal shows which mistake costs you most.", "13 made-up trades that broke the plan. One block is one trade: the longer, the more it lost. Green made money. A stop is the price where you planned to give up. Move it away, and the loss can grow."],
    lessons: ["Eight harder lessons", "Levels 7 and 8, for when you know the basics. This is how the first one starts:", "The rest opens with PRO"],
    level: "Level {n}",
    wait: "Start with the {n} free lessons",
    undecided: ["How do I pay, cancel or get a refund?", "Not decided yet. The answer will be here before PRO goes on sale."],
    go: { signals: "Open the signals", replay: "Open Market replay", journal: "Open your journal", lessons: "Open level 7" },
  },
  hinglish: {
    title: "Saare signal dekho, sirf thode nahi.",
    plain: "Signal matlab ek trade ka plan: coin kab kharidna hai, kab bechna hai. PRO mein har plan poora dikhta hai, jab trade abhi chal hi raha hota hai.",
    price: "har mahine, ya ₹{yearly} saal ka",
    sale: "Abhi bik nahi raha. Khulte hi ek email aayega.",
    plates: "Free mein zyada tar chalte plan band hote hain, kuch khule. Price US dollar mein. Kuch trade haarte bhi hain: tab plan laal line par haar maan leta hai.",
    have: "Tumhare paas PRO hai. Neeche sab khula hai.",
    account: "Tumhara account",
    replay: ["Beete hue din par trade karo", "Yeh Market replay hai: koi purana din chuno. Agla price tab tak chhupa rahega jab tak tum faisla na lo, aur paisa nakli hai."],
    journal: ["Tumhari sabse mehngi galti", "Apne trade likho. Kuch hafte baad journal dikhata hai kaunsi galti sabse mehngi padi.", "13 banaye hue trade jinme plan toda gaya. Ek block ek trade hai: jitna lamba, utna nuksaan. Hare mein kamai hui. Stop matlab woh price jahan haar maanna tay tha. Use door khiskaya, to nuksaan badh sakta hai."],
    lessons: ["Aath mushkil lesson", "Level 7 aur 8, jab basics aa jayein. Pehla lesson aise shuru hota hai:", "Baaki PRO mein khulta hai"],
    level: "Level {n}",
    wait: "Pehle {n} free lesson karo",
    undecided: ["Payment, cancel aur refund kaise hoga?", "Abhi tay nahi hua. PRO bikne se pehle jawab yahin hoga."],
    go: { signals: "Signals kholo", replay: "Market replay kholo", journal: "Apna journal kholo", lessons: "Level 7 kholo" },
  },
};

/** A still page: layout, type and light carry it. Only the price, the questions and the form answer to a tap. */
export function ProView({ locale }: { locale: Locale }) {
  const p = proCopy[locale];
  const w = words[locale];
  const plans = planCopy(locale);
  const example = homeCopy[locale].common.exampleLabel;
  const [free, pro] = p.plans;
  // "The same", as the paper trading row says it.
  const same = p.whenReady.find((f) => f.feature === "paperTrading")?.row[2];
  const replayWorks = plans.sections.some((s) => s.feature === "marketReplay");
  const freeLessons = levels.filter((l) => l.access !== "pro").reduce((n, l) => n + l.lessons.length, 0);
  const proLessons = levels.filter((l) => l.access === "pro").flatMap((l) => l.lessons.map((x) => ({ ...x, level: l.level })));
  const [first, ...later] = proLessons;
  // Answers only the owner can give are marked in the copy. Until then one line says so for all of them.
  const decided = plans.faq.filter((f) => f.id !== "assistant" && !f.a.includes("[OWNER"));
  const faq = decided.length < plans.faq.filter((f) => f.id !== "assistant").length ? [...decided, { id: "undecided", q: w.undecided[0], a: w.undecided[1] }] : decided;
  /** Members get the real thing next to each picture. */
  const member = (to: string, text: string) => (
    <NotForPro
      instead={
        <Link href={href(locale, to)} className="btn btn-line mt-7">
          {text}
        </Link>
      }
    >
      {null}
    </NotForPro>
  );
  return (
    <div data-room="pro" className="pro-page">
      <section className="pro-top">
        <div className="shell">
          <h1 className="big" data-locale={locale}>
            <Title>{w.title}</Title>
          </h1>
          <div className="pro-offer">
            <p>{w.plain}</p>
            <NotForPro
              instead={
                <div className="pro-have">
                  <p>{w.have}</p>
                  <Link href={href(locale, "/signals")} className="btn btn-solid">
                    {w.go.signals}
                  </Link>
                  <Link href={href(locale, "/account")} className="link">
                    {w.account}
                  </Link>
                </div>
              }
            >
              <div className="pro-buy">
                <p className="num">
                  <b className="big">₹{planNumbers.monthly}</b> <span>{withPlan(w.price)}</span>
                </p>
                <a href={p.hero.button.href} className="btn btn-solid">
                  {p.hero.button.label}
                </a>
                <small>{w.sale}</small>
              </div>
            </NotForPro>
          </div>
          <div className="pro-stage">
            <TwoPlates locale={locale} example={example} />
            <p className="pro-note">{w.plates}</p>
          </div>
        </div>
      </section>

      {replayWorks && (
        <section className="pro-replay">
          <div className="shell">
            <div className="pro-replay-words">
              <h2 className="big"><Title>{w.replay[0]}</Title></h2>
              <div>
                <p className="lead">{w.replay[1]}</p>
                {member("/paper-trading/replay", w.go.replay)}
              </div>
            </div>
            <ReplayStill locale={locale} example={example} />
          </div>
        </section>
      )}

      <section className="pro-journal">
        <div className="shell">
          <MistakeStill locale={locale} />
          <div>
            <h2 className="big"><Title>{w.journal[0]}</Title></h2>
            <p className="lead">{w.journal[1]}</p>
            <p className="pro-note">
              <i className="tag tag-example">{example}</i> {w.journal[2]}
            </p>
            {member("/journal", w.go.journal)}
          </div>
        </div>
      </section>

      <section className="pro-lessons">
        <div className="shell">
          <div>
            <h2 className="big"><Title>{w.lessons[0]}</Title></h2>
            <p className="lead">{w.lessons[1]}</p>
            {member(`/academy/${first.slug}`, w.go.lessons)}
          </div>
          {/* A pile of glass pages. Only the public opening of the first one is on the page, never lesson text. */}
          <div className="pile">
            <ol>
              {[...later].reverse().map((x, i) => (
                <li key={x.slug} className="pane" style={{ marginInline: `${((later.length - i) * 1.1).toFixed(1)}%` }}>
                  <Link href={lessonHref(locale, x.slug)}>
                    <b className="big num">{x.order}</b> {x.title[locale]}
                  </Link>
                </li>
              ))}
            </ol>
            <article className="pane">
              <p className="num">
                <b className="big">{first.order}</b> {w.level.replace("{n}", String(first.level))}
              </p>
              <h3>
                <Link href={lessonHref(locale, first.slug)}>{first.title[locale]}</Link>
              </h3>
              <p>{first.opening?.[locale] ?? first.promise[locale]}</p>
              <NotForPro>
                <p className="pile-rest">
                  <Lock /> {w.lessons[2]}
                </p>
              </NotForPro>
            </article>
          </div>
        </div>
      </section>

      <section className="pro-honest">
        <div className="shell">
          <h2 className="big"><Title>{p.honest.title}</Title></h2>
          <ol>
            {p.honest.items.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <div className="pro-free">
            <h3>{p.safety.title}</h3>
            <p>{p.safety.text}</p>
            <Link href={href(locale, "/academy")} className="link">
              {w.wait.replace("{n}", String(freeLessons))}
            </Link>
          </div>
        </div>
      </section>

      <section id="compare" className="pro-compare">
        <div className="shell">
          <h2 className="big">
            {free.name} / <em>{pro.name}</em>
          </h2>
          <table>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{p.table.feature}</span>
                </th>
                <th scope="col">
                  {free.name}
                  <b className="big num">{free.price}</b>
                </th>
                <th scope="col">
                  {pro.name}
                  <PriceSwitch prices={{ monthly: withPlan(pro.priceMonthly ?? ""), yearly: withPlan(pro.priceYearly ?? "") }} saves={withPlan(p.switch.saves)} words={p.switch} />
                </th>
              </tr>
            </thead>
            <tbody>
              {plans.rows.map(([name, a, b]) => (
                <tr key={name} data-same={a === b || b === same}>
                  <th scope="row">{name}</th>
                  <td data-label={free.name}>{a}</td>
                  <td data-label={pro.name}>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pro-ask">
        <div className="shell">
          <div>
            <h2 className="big-3"><Title>{p.faq.title}</Title></h2>
            {faq.map((f) => (
              <details key={f.id}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <NotForPro>
            <div id="waitlist" className="pane pro-join">
              <h2 className="big-3"><Title>{p.waitlist.title}</Title></h2>
              <p>{p.waitlist.text}</p>
              <Waitlist copy={p.waitlist} locale={locale} />
            </div>
          </NotForPro>
        </div>
      </section>
    </div>
  );
}
