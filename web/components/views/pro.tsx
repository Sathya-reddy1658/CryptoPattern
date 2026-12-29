import Link from "next/link";
import { MemberCard } from "@/components/pro/member-card";
import { AlertDemo, JournalDemo, NotForPro, Plans, TwoViews, Waitlist } from "@/components/pro/parts";
import { brand } from "@/config/brand";
import type { FullSignal, Locale } from "@/lib/contracts";
import { boardCopy } from "@/lib/ui/board-copy";
import { proCopy } from "@/lib/ui/copy";
import { lessonHref, levels } from "@/lib/ui/course";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { planCopy, planNumbers, withPlan } from "@/lib/ui/plan-copy";

const words = {
  en: { member: "Member", have: "You have PRO. Everything below is open for you.", account: "Your account", undecided: "Not decided yet. The answer will be here before PRO goes on sale.", switch: "Email me about signals", quiet: "Quiet. The board still updates on the site.", reason: "Sharp rise, then a tidy pullback. Entry sits above the flag, stop below it." },
  hinglish: { member: "Member", have: "Aapke paas PRO hai. Neeche sab khula hai.", account: "Aapka account", undecided: "Abhi tay nahi hua. PRO bikne se pehle jawab yahin hoga.", switch: "Signals ke email bhejo", quiet: "Shaanti. Site par board phir bhi update hota rahega.", reason: "Tez chadhai, phir saaf sa pullback. Entry flag ke upar, stop uske neeche." },
};

/** The example from the scroll story, still running, so both views have something to show. */
const example = (reason: string): FullSignal => ({
  id: "example",
  example: true,
  symbol: "BTCUSDT",
  coin: "BTC",
  direction: "long",
  timeframe: "4h",
  pattern: "bull-flag",
  status: "active",
  createdAt: "2026-12-28T04:30:00.000Z",
  locked: false,
  entry: "60000",
  stop: "58800",
  targets: ["61200", "62400", "64200"],
  reason,
  expiresAt: "2026-12-30T04:30:00.000Z",
  marketPriceAtPost: null,
  currentStop: "58800",
  filledAt: "2026-12-28T05:30:00.000Z",
  fillPrice: "60000",
  closedAt: null,
  resultAfterFees: null,
  feesRate: 0.002,
  events: [],
});

export function ProView({ locale }: { locale: Locale }) {
  const p = proCopy[locale];
  const w = words[locale];
  const plans = planCopy(locale);
  const board = boardCopy(locale);
  const label = homeCopy[locale].common.exampleLabel;
  const [free, pro] = p.plans;
  return (
    <div data-room="pro" className="overflow-x-clip">
      <header className="room-light">
        <div className="shell grid items-center gap-x-10 pb-16 pt-28 md:pt-32 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 className="max-w-[9ch]">{p.hero.title}</h1>
            <p className="lead mt-6 max-w-[40ch]">{p.hero.sub}</p>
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
              <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                <a href={p.hero.button.href} className="btn btn-solid">
                  {p.hero.button.label}
                </a>
                <a href={p.hero.second.href} className="link inline-flex min-h-11 items-center">
                  {p.hero.second.label}
                </a>
              </div>
            </NotForPro>
          </div>
          <MemberCard name={p.hero.cardName} member={w.member} alt={p.hero.altText} brand={brand.name} />
        </div>
      </header>

      <section className="shell band">
        <h2>{p.slider.title}</h2>
        <p className="lead mb-8 mt-3">{p.slider.sub}</p>
        <TwoViews signal={example(w.reason)} copy={p.slider} board={board} />
        <p className="mt-4 max-w-[66ch] text-muted">{p.slider.note}</p>
      </section>

      <section className="bg-[linear-gradient(#0d0a05,transparent)]">
        <div className="shell band !pb-10">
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
        <h2>{p.table.title}</h2>
        <table className="mt-10 w-full text-left max-md:block">
          <thead className="max-md:sr-only">
            <tr className="border-b border-gold/60 text-xl">
              <th className="w-1/3 py-4 pr-6">{p.table.feature}</th>
              <th className="py-4 pr-6">{free.name}</th>
              <th className="px-6 py-4 text-[#ffe08a]">{pro.name}</th>
            </tr>
          </thead>
          <tbody className="max-md:block">
            {plans.rows.map(([name, a, b]) => (
              <tr key={name} className="border-b border-rule align-top max-md:grid max-md:grid-cols-2 max-md:gap-x-5 max-md:py-5">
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

      <section className="shell band">
        <h2>{p.lessons.title}</h2>
        <p className="lead mt-3 max-w-[48ch]">{p.lessons.sub}</p>
        <div className="mt-10 grid gap-x-14 gap-y-12 lg:grid-cols-2">
          {levels
            .filter((l) => l.access === "pro")
            .map((l) => (
              <div key={l.level}>
                <h3 className="text-3xl text-[#ffe08a]">
                  {l.level}. {l.title[locale]}
                </h3>
                <div className="mt-4 border-t border-rule">
                  {l.lessons.map((x) => (
                    <details key={x.slug} className="group border-b border-rule">
                      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold">
                        {x.title[locale]}
                        <span aria-hidden className="text-3xl leading-none text-gold transition-transform duration-200 group-open:rotate-45">
                          +
                        </span>
                      </summary>
                      <p className="pb-2">{x.opening?.[locale] ?? x.promise[locale]}</p>
                      <Link href={lessonHref(locale, x.slug)} className="link mb-4 inline-flex min-h-11 items-center">
                        {p.lessons.open}
                      </Link>
                    </details>
                  ))}
                </div>
              </div>
            ))}
        </div>
        <p className="mt-8">{p.lessons.freeFirst}</p>
      </section>

      <section className="bg-[linear-gradient(120deg,#171006,transparent_70%)]">
        <div className="shell band grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2>{p.journal.title}</h2>
            <p className="lead mt-4">{p.journal.sub}</p>
            <p className="mt-4 text-muted">{p.journal.keep}</p>
          </div>
          <JournalDemo views={p.journal.views} example={p.journal.example} locale={locale} />
        </div>
      </section>

      <section className="shell band grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="lg:order-2">
          <h2>{p.alerts.title}</h2>
          <p className="lead mt-4">{p.alerts.sub}</p>
          <p className="mt-4 text-muted">{p.alerts.late}</p>
        </div>
        <AlertDemo sample={p.alerts.sample} example={label} label={w.switch} quiet={w.quiet} />
      </section>

      {plans.sections.map((s) => (
        <section key={s.feature} className="shell grid gap-x-16 gap-y-6 border-t border-gold/40 py-16 lg:grid-cols-2">
          <div>
            <h2>{s.title}</h2>
            <p className="lead mt-4">{s.sub}</p>
          </div>
          <div className="self-end">
            <ul className="grid gap-3 text-xl font-semibold">
              {s.points.map((x) => (
                <li key={x} className="border-l-4 border-gold pl-4">
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-muted">{s.note}</p>
          </div>
        </section>
      ))}

      <section className="bg-[#f5f1e8] text-[#17130c]">
        <div className="shell band grid gap-x-16 gap-y-12 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <h2>{p.honest.title}</h2>
            <ol className="mt-8 grid gap-5">
              {p.honest.items.map((x, i) => (
                <li key={x} className="flex gap-5 text-xl md:text-2xl">
                  <span className="display num w-8 shrink-0 text-3xl text-[#b0410a]">{i + 1}</span>
                  {x}
                </li>
              ))}
            </ol>
          </div>
          <div className="self-end border-t-4 border-[#17130c] pt-5">
            <h3 className="text-3xl">{p.safety.title}</h3>
            <p className="mt-3">{p.safety.text}</p>
          </div>
        </div>
      </section>

      <section className="shell band grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.6fr]">
        <h2>{p.faq.title}</h2>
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
          <div className="shell band grid gap-x-16 gap-y-10 lg:grid-cols-2">
            <div>
              <h2>{p.waitlist.title}</h2>
              <p className="lead mt-4 max-w-[36ch]">{p.waitlist.text}</p>
              <p className="num mt-4 text-muted">
                ₹{planNumbers.monthly} / ₹{planNumbers.yearly}
              </p>
            </div>
            <Waitlist copy={p.waitlist} locale={locale} />
          </div>
        </section>
      </NotForPro>
    </div>
  );
}
