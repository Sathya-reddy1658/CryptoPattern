import Link from "next/link";
import { ProgressPanel } from "@/components/account/progress-panel";
import { SignInForm } from "@/components/account/sign-in-form";
import { CandleGame } from "@/components/game/candle-game";
import { TraderQuiz } from "@/components/quiz/trader-quiz";
import { ScamChecker } from "@/components/scam/scam-checker";
import { PageHead } from "@/components/shell/page-head";
import { SignalLog } from "@/components/signals/signal-log";
import { LiquidationSim } from "@/components/sim/liquidation-sim";
import { CryptoTaxTool } from "@/components/tools/crypto-tax";
import { PositionSizeTool } from "@/components/tools/position-size";
import type { Locale } from "@/lib/contracts";
import { getDoc, listDocs } from "@/lib/ui/content";
import { href } from "@/lib/ui/i18n";
import firstRound from "@/lib/ui/mock/first-round.json";
import months from "@/lib/ui/mock/months.json";
import { roundFrom } from "@/lib/ui/mock/rounds";
import { traderTypes, type TraderType } from "@/lib/ui/quiz";

type P = { locale: Locale };

export function PlayView({ locale }: P) {
  const en = locale === "en";
  return (
    <div className="floor">
      <div className="shell grid gap-6 pb-14 pt-6 lg:grid-cols-[4fr_8fr] lg:gap-14 lg:pt-12">
        <div>
          <h1 className="text-4xl md:text-6xl">{en ? "Guess the next candle" : "Agli candle guess karo"}</h1>
          <p className="mt-3 max-w-[40ch]">
            {en ? "Real past charts, picked at random. Ten seconds each. Just for practice: no money, no prizes." : "Asli purane charts, random chune hue. Har ek ke liye das second. Sirf practice: na paisa, na inaam."}
          </p>
        </div>
        <CandleGame locale={locale} first={roundFrom(firstRound)} />
      </div>
    </div>
  );
}

export function QuizView({ locale }: P) {
  const en = locale === "en";
  const lessons = Object.fromEntries(
    Object.entries(traderTypes).map(([type, info]) => [type, href(locale, getDoc("lessons", locale, info.lesson) ? `/lessons/${info.lesson}` : "/learn")]),
  ) as Record<TraderType, string>;
  return (
    <div className="floor">
      <div className="shell min-h-[80dvh] pb-14 pt-6 lg:pt-12">
        <h1 className="mb-7 text-3xl md:text-4xl">{en ? "What kind of trader are you?" : "Kaunsa trader hai tu?"}</h1>
        <TraderQuiz locale={locale} lessons={lessons} />
      </div>
    </div>
  );
}

export function SimulatorView({ locale }: P) {
  const en = locale === "en";
  return (
    <div className="floor">
      <div className="shell pb-14 pt-6 lg:pt-12">
        <h1>{en ? "How long can ₹10,000 survive?" : "₹10,000 kitne din bachega?"}</h1>
        <p className="mb-8 mt-4 max-w-[52ch]">
          {en
            ? "Drag the slider and watch the same real month end differently. The goal is not profit. The goal is to still have an account on day 30."
            : "Slider kheencho aur dekho wahi asli mahina alag kaise khatam hota hai. Goal profit nahi hai. Goal hai ki din 30 par account bacha ho."}
        </p>
        <LiquidationSim locale={locale} months={months} />
        <p className="mt-10 border-t border-rule pt-6">
          <Link className="link" href={href(locale, "/tools/position-size")}>
            {en ? "Now work out a position size that can survive" : "Ab aisi position size nikaalo jo bach sake"}
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ToolsView({ locale }: P) {
  const en = locale === "en";
  const tools = en
    ? [
        ["/tools/position-size", "Position size", "Pick how many rupees one trade can lose. We work out the size."],
        ["/tools/crypto-tax", "Crypto tax and TDS", "Estimate tax on spot trades, and see why futures tax is disputed."],
        ["/simulator", "Liquidation simulator", "Turn up the leverage and see which day ends the account."],
      ]
    : [
        ["/tools/position-size", "Position size", "Ek trade mein kitne rupaye jaa sakte hain, aap chuno. Size hum nikaalenge."],
        ["/tools/crypto-tax", "Crypto tax aur TDS", "Spot trades ka andaazan tax, aur futures tax par vivaad kyun hai."],
        ["/simulator", "Liquidation simulator", "Leverage badhao aur dekho account kis din saaf hota hai."],
      ];
  return (
    <>
      <PageHead title={en ? "Tools in rupees" : "Rupaye wale tools"} seed={12}>
        {en ? "Free, no sign-in. Nothing you type leaves your phone." : "Free, sign-in nahi chahiye. Jo bhi likhoge, phone se bahar nahi jaata."}
      </PageHead>
      <ul className="shell py-6 md:py-12">
        {tools.map(([path, name, text]) => (
          <li key={path} className="border-b-2 border-rule last:border-0">
            <Link href={href(locale, path)} className="group grid gap-1 py-7 md:grid-cols-[5fr_7fr] md:items-baseline md:gap-10">
              <span className="text-3xl font-extrabold leading-tight tracking-tight decoration-accent decoration-4 underline-offset-4 group-hover:underline md:text-4xl">{name}</span>
              <span className="text-lg text-muted">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function PositionSizeView({ locale }: P) {
  const en = locale === "en";
  return (
    <>
      <PageHead title={en ? "Position size calculator" : "Position size calculator"} seed={8}>
        {en ? "Decide the loss first. The size follows from it." : "Pehle loss tay karo. Size usi se niklegi."}
      </PageHead>
      <div className="shell py-10 md:py-16">
        <PositionSizeTool locale={locale} />
      </div>
    </>
  );
}

export function TaxView({ locale }: P) {
  const en = locale === "en";
  return (
    <>
      <PageHead title={en ? "Crypto tax and TDS estimator" : "Crypto tax aur TDS estimator"} seed={18}>
        {en ? "An estimate for learning, not tax advice." : "Seekhne ke liye andaaza, tax advice nahi."}
      </PageHead>
      <div className="shell py-10 md:py-16">
        <CryptoTaxTool locale={locale} />
      </div>
    </>
  );
}

export function ScamView({ locale }: P) {
  const en = locale === "en";
  const docs = listDocs("safety", locale);
  return (
    <>
      <PageHead title={en ? "Is this a scam?" : "Kya yeh scam hai?"} seed={5}>
        {en ? "Answer honestly. It takes a minute, and your answers are saved only if you are signed in." : "Sach sach jawab do. Ek minute lagega, aur jawab tabhi save hote hain jab aap sign in ho."}
      </PageHead>
      <div className="shell py-10 md:py-16">
        <ScamChecker locale={locale} />
        <noscript>
          <p className="mt-6 font-semibold">
            {en
              ? "Without JavaScript, remember this: guaranteed profit, a fee before withdrawal, or a request for your OTP means stop. Helpline: 1930."
              : "JavaScript band hai toh bas yeh yaad rakho: guaranteed profit, withdrawal se pehle fee, ya OTP maangna, matlab ruk jao. Helpline: 1930."}
          </p>
        </noscript>
        {docs.length > 0 && (
          <section className="mt-14 border-t-2 border-rule pt-8">
            <h2>{en ? "Read more on safety" : "Safety par aur padho"}</h2>
            <ul className="mt-4">
              {docs.map((d) => (
                <li key={d.meta.slug}>
                  <Link className="link inline-flex min-h-11 items-center text-lg" href={href(locale, `/safety/${d.meta.slug}`)}>
                    {d.meta.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

export function ProgressView({ locale }: P) {
  const en = locale === "en";
  const lessons = listDocs("lessons", locale).map((d) => ({ slug: d.meta.slug, title: d.meta.title }));
  return (
    <div className="shell py-10 md:py-16">
      <h1 className="mb-10">{en ? "Your progress" : "Aapki progress"}</h1>
      <ProgressPanel locale={locale} lessons={lessons} />
    </div>
  );
}

export function SignInView({ locale }: P) {
  const en = locale === "en";
  return (
    <div className="shell py-10 md:py-16">
      <h1>
        {/* Fixed line break: otherwise the page jumps when the font arrives. */}
        {en ? "Keep your" : "Apni progress"}
        <br />
        {en ? "progress" : "sambhalo"}
      </h1>
      <p className="mb-1 mt-4 max-w-[52ch]">
        {en ? "Sign-in is only for saving lessons and streaks across phones. Every lesson, game and tool works without it." : "Sign-in sirf lessons aur streak ko har phone par save rakhne ke liye hai. Lesson, game aur tools iske bina bhi chalte hain."}
      </p>
      <p className="mb-6">
        <Link className="link inline-flex min-h-11 items-center" href={href(locale, "/privacy")}>
          {en ? "Privacy page" : "Privacy page"}
        </Link>
      </p>
      <SignInForm locale={locale} />
    </div>
  );
}

export function SignalsView({ locale }: P) {
  const en = locale === "en";
  return (
    <div className="shell py-10 md:py-16">
      <h1>{en ? "The full signal log" : "Poora signal log"}</h1>
      <div className="mb-8 mt-4 grid max-w-[62ch] gap-3">
        <p>
          {en
            ? "Every call, in the order it was written, including open and losing ones. Each entry carries the fingerprint of the one before it, so a quiet edit would show."
            : "Har call, jis order mein likhi gayi, open aur loss wali bhi. Har entry mein pichhli entry ka fingerprint hai, isliye chupke se badla toh dikh jaayega."}
        </p>
        <p>{en ? "We do not show a win rate. This is a record, not advice." : "Hum win rate nahi dikhate. Yeh record hai, salah nahi."}</p>
      </div>
      <SignalLog locale={locale} />
    </div>
  );
}
