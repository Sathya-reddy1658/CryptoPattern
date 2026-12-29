import Link from "next/link";
import { KolamArt } from "@/components/chart/kolam";
import { PatternGrid } from "@/components/content/pattern-grid";
import { CandleGame } from "@/components/game/candle-game";
import { LuckChart } from "@/components/game/luck-chart";
import { RiskNote } from "@/components/shell/risk-note";
import { LiquidationSim } from "@/components/sim/liquidation-sim";
import type { Locale } from "@/lib/contracts";
import { listPatterns } from "@/lib/ui/content";
import { href } from "@/lib/ui/i18n";
import firstRound from "@/lib/ui/mock/first-round.json";
import months from "@/lib/ui/mock/months.json";
import { answerFor, roundFrom } from "@/lib/ui/mock/rounds";
import { scamKinds } from "@/lib/ui/scam";

const copy = {
  en: {
    h1: "Next candle: up or down?",
    lede: "This chart really happened. Draw the next candle with your finger, then see the truth. Free, no sign-up.",
    noscript: (up: boolean) => `The drawing game needs JavaScript. On this chart, the next candle went ${up ? "up" : "down"}.`,
    luck: "Your real rival is a coin",
    luckBody: "Toss a coin ten times and it gets 4 to 6 right about two times in three. So ten good guesses prove very little. We always show your score next to the coin’s.",
    play: "Play 10-second rounds",
    sim: "Turn up the leverage. Watch the account go.",
    simBody: "Same ₹10,000, same real Bitcoin month. Only the slider changes.",
    scam: "Is this a scam?",
    scamBody: "Answer a few yes or no questions before you send anyone a rupee.",
    patterns: "Every pattern fails sometimes. We count how often.",
    patternsBody: "Each pattern page shows its own test result, bad ones included. If we have not tested it, we say so.",
    all: "See all patterns",
    quiz: "What kind of trader are you?",
    quizBody: "Five questions, 30 seconds. You get a type, a card and the right first lesson.",
    quizCta: "Take the quiz",
    who: "What we will never do",
    never: [
      ["Message you first", "If someone with our name texts you, it is not us."],
      ["Hold your money", "There is no wallet, deposit or trade button here."],
      ["Promise profit", "Nobody can. We show what fails instead."],
      ["Sell you a prize", "The games are free. Points cannot be bought or cashed."],
    ],
    handles: "Check our official handles",
    about: "Who runs this",
  },
  hinglish: {
    h1: "Agli candle: upar ya neeche?",
    lede: "Yeh chart sach mein hua tha. Ungli se agli candle banao, phir sach dekho. Free hai, sign-up nahi chahiye.",
    noscript: (up: boolean) => `Drawing wale game ko JavaScript chahiye. Is chart mein agli candle ${up ? "upar" : "neeche"} gayi thi.`,
    luck: "Asli muqabla sikke se hai",
    luckBody: "Sikka das baar uchhalo, teen mein se do baar 4 se 6 sahi aa jaate hain. Matlab das sahi guess se kuch saabit nahi hota. Isliye hum aapka score hamesha sikke ke saath dikhate hain.",
    play: "10 second wale rounds khelo",
    sim: "Leverage badhao. Account saaf hote dekho.",
    simBody: "Wahi ₹10,000, wahi asli Bitcoin mahina. Bas slider badalta hai.",
    scam: "Kya yeh scam hai?",
    scamBody: "Kisi ko ek rupaya bhejne se pehle kuch haan ya nahi wale sawaal.",
    patterns: "Har pattern kabhi na kabhi fail hota hai. Hum ginte hain kitni baar.",
    patternsBody: "Har pattern page par uska apna test result hai, kharaab wale bhi. Test nahi kiya toh saaf likha hai.",
    all: "Saare patterns dekho",
    quiz: "Kaunsa trader hai tu?",
    quizBody: "Paanch sawaal, 30 second. Aapka type, ek card, aur sahi pehla lesson.",
    quizCta: "Quiz khelo",
    who: "Hum yeh kabhi nahi karenge",
    never: [
      ["Pehle message", "Hamare naam se koi message kare toh woh hum nahi hain."],
      ["Aapka paisa rakhna", "Yahan na wallet hai, na deposit, na trade button."],
      ["Profit ka vaada", "Koi kar hi nahi sakta. Hum dikhate hain kya fail hota hai."],
      ["Inaam bechna", "Games free hain. Points na kharid sakte ho, na cash kar sakte ho."],
    ],
    handles: "Hamare asli handles dekho",
    about: "Isko kaun chalata hai",
  },
};

export function HomeView({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const patterns = listPatterns(locale).slice(0, 8);
  const first = roundFrom(firstRound);
  return (
    <>
      <section className="floor relative overflow-hidden">
        <KolamArt n={9} seed={3} animate colored className="absolute -bottom-[26rem] -left-32 hidden w-[44rem] lg:block" />
        <div className="shell relative grid gap-4 pb-8 pt-4 lg:grid-cols-[5fr_7fr] lg:gap-12 lg:pb-14 lg:pt-8">
          <div className="lg:pt-10">
            <h1>{t.h1}</h1>
            <p className="mt-3 max-w-[38ch] leading-snug md:text-xl lg:mt-5">{t.lede}</p>
          </div>
          <div>
            <CandleGame locale={locale} first={first} hero />
            <noscript>
              <p className="mt-3 font-semibold">{t.noscript(answerFor(firstRound, null).answer === "up")}</p>
            </noscript>
          </div>
        </div>
      </section>

      <RiskNote locale={locale} label="Risk warning" />

      <section className="shell grid items-center gap-8 py-14 md:grid-cols-2 md:gap-16 md:py-24">
        <div>
          <h2>{t.luck}</h2>
          <p className="mt-4 max-w-[48ch]">{t.luckBody}</p>
          <Link className="btn btn-solid mt-6" href={href(locale, "/play")}>
            {t.play}
          </Link>
        </div>
        <LuckChart played={10} correct={null} locale={locale} />
      </section>

      <section className="floor">
        <div className="shell py-14 md:py-24">
          <h2 className="max-w-[18ch] md:text-6xl">{t.sim}</h2>
          <p className="mb-8 mt-4 max-w-[48ch]">{t.simBody}</p>
          <LiquidationSim locale={locale} months={months.slice(0, 4)} />
        </div>
      </section>

      <section className="shell py-14 md:py-24">
        <div className="md:grid md:grid-cols-[5fr_7fr] md:gap-16">
          <div>
            <h2>{t.scam}</h2>
            <p className="mt-4 max-w-[40ch]">{t.scamBody}</p>
          </div>
          <ul className="mt-6 md:mt-0">
            {scamKinds.map((k) => (
              <li key={k.id} className="border-t-2 border-current last:border-b-2">
                <Link href={`${href(locale, "/scam-check")}#${k.id}`} className="flex min-h-20 items-center justify-between gap-4 py-4 text-2xl font-bold leading-tight decoration-accent decoration-[3px] underline-offset-4 hover:underline md:text-3xl">
                  {k.label[locale]}
                  <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="floor">
        <div className="shell py-14 md:py-24">
          <h2 className="max-w-[22ch]">{t.patterns}</h2>
          <p className="mb-8 mt-4 max-w-[52ch]">{t.patternsBody}</p>
          <PatternGrid docs={patterns} locale={locale} />
          <Link className="btn btn-solid mt-8" href={href(locale, "/patterns")}>
            {t.all}
          </Link>
        </div>
      </section>

      <section className="relative overflow-hidden bg-banner text-on-banner">
        <KolamArt n={9} seed={15} colored className="absolute -bottom-64 left-1/2 w-[30rem] -translate-x-1/2 md:-right-24 md:-top-24 md:bottom-auto md:left-auto md:w-[44rem] md:translate-x-0" />
        <div className="shell relative pb-72 pt-14 md:py-28">
          <h2 className="max-w-[10ch] text-5xl md:text-7xl">{t.quiz}</h2>
          <p className="mt-5 max-w-[36ch] text-lg font-medium md:text-xl">{t.quizBody}</p>
          <Link className="btn mt-7 bg-on-banner text-banner" href={href(locale, "/quiz")}>
            {t.quizCta}
          </Link>
        </div>
      </section>

      <section className="shell py-14 md:py-24">
        <h2>{t.who}</h2>
        <dl className="mt-8 grid gap-x-16 gap-y-7 md:grid-cols-2">
          {t.never.map(([k, v]) => (
            <div key={k}>
              <dt className="text-2xl font-bold leading-tight">{k}</dt>
              <dd className="mt-1 max-w-[44ch] text-muted">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link className="btn btn-solid" href={href(locale, "/official-handles")}>
            {t.handles}
          </Link>
          <Link className="btn btn-line" href={href(locale, "/about")}>
            {t.about}
          </Link>
        </div>
      </section>
    </>
  );
}
