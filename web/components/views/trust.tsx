import type { ReactNode } from "react";
import { brand, isSet } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { shortDate, type Text } from "@/lib/ui/i18n";
import { RISK } from "@/lib/ui/legal";
import survival from "@/lib/ui/mock/survival.json";

export type TrustPage = "about" | "method" | "corrections" | "official-handles" | "privacy" | "terms" | "risk";

type Block = [heading: string, ...body: ReactNode[]];
interface Page {
  title: Text;
  description: Text;
  /** Legal pages stay marked as drafts until a lawyer has read them. */
  legalDraft?: boolean;
  blocks: Record<Locale, Block[]>;
}

/** Shown in place of facts only the owner can supply. */
function Todo({ children }: { children: ReactNode }) {
  return <span className="block rounded-md border-2 border-dashed border-current px-4 py-3 font-semibold">PLACEHOLDER: {children}</span>;
}

const handle = (label: string, value: string, todo: string) => (
  <span key={label} className="block">
    <strong>{label}:</strong> {isSet(value) ? value : <Todo>{todo}</Todo>}
  </span>
);

const period = `${shortDate(survival.from)} – ${shortDate(survival.to)}`;

export const trustPages: Record<TrustPage, Page> = {
  about: {
    title: { en: "About", hinglish: "Hamare baare mein" },
    description: { en: "Who runs this site and why it exists.", hinglish: "Yeh site kaun chalata hai, aur kyun." },
    blocks: {
      en: [
        ["Who runs this", <Todo key="t">owner’s real name, photo and four-year trading story, in their own words. Include a losing trade and what it taught.</Todo>, "One person makes the lessons here and teaches the same things on Instagram and YouTube."],
        ["What we are not", "Not a tips channel, not an exchange and not a registered adviser. Time spent trading is a story, not proof of profit, so we will not use it as proof."],
        ["Why this site exists", "Most beginners meet crypto through a friend, a reel or a group. Very few get to practise first. Here you can practise on real past charts, for free, and see how often things go wrong."],
        ["How we earn", "Right now, nothing on this site is for sale. We do not take money from exchanges and we do not post referral links."],
      ],
      hinglish: [
        ["Isko kaun chalata hai", <Todo key="t">owner ka asli naam, photo aur chaar saal ki trading story, unke apne shabdon mein. Ek loss wala trade bhi, aur usse kya seekha.</Todo>, "Yahan ke lessons ek hi insaan banata hai, jo yahi cheezein Instagram aur YouTube par bhi sikhata hai."],
        ["Hum kya nahi hain", "Na tips channel, na exchange, na registered adviser. Kitne saal trading ki, yeh ek kahani hai, profit ka saboot nahi. Isliye hum ise saboot ki tarah use nahi karenge."],
        ["Yeh site kyun bani", "Zyada log crypto se kisi dost, reel ya group ke through milte hain. Pehle practice ka mauka bahut kam ko milta hai. Yahan asli purane charts par free mein practice karo, aur dekho cheezein kitni baar galat jaati hain."],
        ["Hum kamate kaise hain", "Abhi is site par kuch bhi bikta nahi hai. Hum exchange se paisa nahi lete aur referral link nahi daalte."],
      ],
    },
  },
  method: {
    title: { en: "How we test", hinglish: "Hum test kaise karte hain" },
    description: { en: "Where every number on this site comes from.", hinglish: "Is site ka har number kahan se aata hai." },
    blocks: {
      en: [
        ["Pattern tests", "Each pattern gets a written rule first, so a computer can find it without anyone choosing nice examples. We then count every time it appeared, what happened next, and how often it failed.", "Next to each result you see the sample size, the dates, the candle size and the fees we counted. If a test covers less than 12 months, we do not show a rate. If there is no test, the page says so."],
        ["Candle game", "The charts are real past candles of large coins such as Bitcoin and Ethereum, priced in USDT. A random generator picks them, not a person. The coin and date appear after you answer.", "We show your score next to a coin toss because each round has two answers. Beating the coin over ten rounds is often just luck."],
        ["Liquidation simulator", `It uses real daily Bitcoin prices, ${period}. We start a pretend trade on each of ${survival.starts} days and check whether the price touched the forced-exit level within 30 days.`, "The model is simple: one trade, 0.5% maintenance margin, no fees and no funding. Start days overlap, so they are not separate experiments. It describes the past and is not a forecast."],
        ["Tax estimator", "It uses the general rates for spot crypto: 30% on each profit, 4% cess on that tax and 1% TDS on sales. Futures tax is disputed, so we show two readings and choose neither."],
      ],
      hinglish: [
        ["Pattern test", "Har pattern ka pehle ek likha hua rule banta hai, taaki computer khud dhoonde aur koi acche examples na chune. Phir hum ginte hain ki kitni baar mila, uske baad kya hua, aur kitni baar fail hua.", "Har result ke saath sample size, dates, candle size aur fees likhi hoti hain. Test 12 mahine se kam ka ho toh hum rate nahi dikhate. Test nahi hua toh page par saaf likha hai."],
        ["Candle game", "Charts Bitcoin aur Ethereum jaise bade coins ki asli purani candles hain, USDT mein. Inhe random generator chunta hai, koi insaan nahi. Coin aur date jawab dene ke baad dikhte hain.", "Score sikke ke saath isliye dikhate hain kyunki har round ke do hi jawab hain. Das rounds mein sikke ko harana aksar sirf kismat hoti hai."],
        ["Liquidation simulator", `Isme Bitcoin ke asli daily prices hain, ${period}. Hum ${survival.starts} dinon mein se har din ek nakli trade shuru karte hain aur dekhte hain ki 30 din mein price zabardasti exit wale level tak pahuncha ya nahi.`, "Model simple hai: ek trade, 0.5% maintenance margin, fees aur funding nahi. Start din overlap karte hain, toh yeh alag-alag experiment nahi hain. Yeh beeta hua kal batata hai, aane wala nahi."],
        ["Tax estimator", "Spot crypto ke aam rates lagte hain: har profit par 30%, us tax par 4% cess, aur bechne par 1% TDS. Futures tax par vivaad hai, isliye hum do tareeke dikhate hain aur koi ek nahi chunte."],
      ],
    },
  },
  corrections: {
    title: { en: "Corrections", hinglish: "Galtiyan aur sudhaar" },
    description: { en: "What we got wrong and when we fixed it.", hinglish: "Humse kya galti hui aur kab theek ki." },
    blocks: {
      en: [
        ["Our mistakes, in public", "When we fix a fact or a number, we list it here with the date, what it said before and what it says now. We do not quietly edit."],
        ["The list", "No corrections yet. The site is new, so expect some."],
        ["Tell us about a mistake", handle("Email", brand.email, "contact email for corrections"), "Send the page link and what looks wrong."],
      ],
      hinglish: [
        ["Hamari galtiyan, sabke saamne", "Jab bhi koi baat ya number theek karte hain, yahan date ke saath likhte hain: pehle kya tha, ab kya hai. Chupke se nahi badalte."],
        ["List", "Abhi tak koi sudhaar nahi. Site nayi hai, toh honge zaroor."],
        ["Galti dikhi toh batao", handle("Email", brand.email, "corrections ke liye contact email"), "Page ka link bhejo aur likho kya galat lag raha hai."],
      ],
    },
  },
  "official-handles": {
    title: { en: "Our only real handles", hinglish: "Hamare asli handles sirf yeh hain" },
    description: { en: "Anyone else using our name is not us.", hinglish: "Hamare naam se koi aur ho, toh woh hum nahi hain." },
    blocks: {
      en: [
        ["Official list", handle("Instagram", brand.social.instagram, "Instagram handle"), handle("YouTube", brand.social.youtube, "YouTube handle"), handle("Email", brand.email, "contact email"), "If a handle is not on this page, treat it as fake, even if the photo and name match."],
        ["We never message you first", "Not on Telegram, WhatsApp or Instagram. If “we” texted you first, block it and report it."],
        ["We never hold your money", "We will never ask for a deposit, a wallet transfer, an OTP, a password or recovery words. We do not trade for anyone."],
        ["If you already sent money", "Call 1930, the national cybercrime helpline, or report at cybercrime.gov.in. The sooner the better."],
      ],
      hinglish: [
        ["Official list", handle("Instagram", brand.social.instagram, "Instagram handle"), handle("YouTube", brand.social.youtube, "YouTube handle"), handle("Email", brand.email, "contact email"), "Jo handle is page par nahi hai, use nakli maano, chahe photo aur naam same ho."],
        ["Hum pehle message nahi karte", "Na Telegram, na WhatsApp, na Instagram. “Humne” pehle message kiya ho toh block karo aur report karo."],
        ["Hum aapka paisa kabhi nahi rakhte", "Hum kabhi deposit, wallet transfer, OTP, password ya recovery words nahi maangenge. Kisi ke liye trade bhi nahi karte."],
        ["Paisa bhej chuke ho?", "1930 par call karo, yeh national cybercrime helpline hai. Ya cybercrime.gov.in par report karo. Jitni jaldi, utna accha."],
      ],
    },
  },
  privacy: {
    title: { en: "Privacy", hinglish: "Privacy" },
    description: { en: "What we store, where and why.", hinglish: "Hum kya save karte hain, kahan aur kyun." },
    legalDraft: true,
    blocks: {
      en: [
        ["Without sign-in", "Your lesson progress, streak, game score, quiz result and animation setting stay in this phone’s browser. Clearing your browser removes them. The candle game also sends each guess to us to be scored, with no name or email attached."],
        ["What you type in tools", "The calculators and the scam checker run on your phone. Those numbers and answers are not sent to us."],
        ["If you sign in", "We store your email, lesson progress, quiz result and game score so they work on another phone. We also store that you confirmed you are 18 or older and agreed to this page. If you use Google, we keep your Google account number, but not your name or photo. Signing in sets a cookie that keeps you signed in."],
        ["What we do not do", "We do not ask for your PAN, bank details, exchange keys or wallet. We do not sell data."],
        ["Videos", "Lesson videos load from YouTube only after you tap play. From then on, YouTube’s own privacy rules apply."],
        ["See or delete your data", "Signed-in learners can download their data or delete their account on the sign-in page. Deleting removes it straight away.", handle("Email", brand.email, "privacy contact and grievance officer name")],
      ],
      hinglish: [
        ["Bina sign-in ke", "Aapki lesson progress, streak, game score, quiz result aur animation setting isi phone ke browser mein rehti hai. Browser clear karoge toh hat jaayegi. Candle game mein har guess score hone ke liye hamare paas aata hai, bina naam ya email ke."],
        ["Tools mein jo likhte ho", "Calculators aur scam checker aapke phone par hi chalte hain. Woh numbers aur jawab hamare paas nahi aate."],
        ["Sign-in karoge toh", "Hum email, lesson progress, quiz result aur game score save karte hain, taaki doosre phone par bhi chale. Yeh bhi save hota hai ki aapne 18+ hona aur is page se sehmat hona confirm kiya. Google use karoge toh Google account number save hota hai, naam ya photo nahi. Sign-in rakhne ke liye ek cookie lagti hai."],
        ["Hum kya nahi karte", "PAN, bank details, exchange keys ya wallet nahi maangte. Data nahi bechte."],
        ["Videos", "Lesson ke video play dabane ke baad hi YouTube se load hote hain. Uske baad YouTube ke apne privacy rules lagte hain."],
        ["Apna data dekho ya delete karo", "Sign-in karne wale sign-in page par apna data download kar sakte hain ya account delete kar sakte hain. Delete turant hota hai.", handle("Email", brand.email, "privacy contact aur grievance officer ka naam")],
      ],
    },
  },
  terms: {
    title: { en: "Terms", hinglish: "Terms" },
    description: { en: "The rules for using this site, in plain words.", hinglish: "Site use karne ke rules, seedhi bhasha mein." },
    legalDraft: true,
    blocks: {
      en: [
        ["18+ only", "Use this site only if you are 18 or older."],
        ["Education, not advice", "Everyone sees the same content. Nothing here is a suggestion to buy, sell or hold anything, and nothing here is written for your personal situation."],
        ["Games are free", "There is no entry fee, stake or prize. Points have no value and cannot be bought, sold or exchanged."],
        ["We can be wrong", "Lessons, tests and calculators can contain mistakes. Check anything important yourself, and ask a professional about tax and law. Fixes are listed on the corrections page."],
        ["Your decisions are yours", "If you trade, you take that risk yourself."],
        ["Who we are, legally", <Todo key="t">legal name, address and governing law, confirmed by the owner’s lawyer.</Todo>],
      ],
      hinglish: [
        ["Sirf 18+", "Umar 18 ya zyada ho tabhi yeh site use karo."],
        ["Padhai hai, salah nahi", "Sabko same content dikhta hai. Yahan kuch bhi kharidne, bechne ya rakhne ki salah nahi hai, aur kuch bhi aapki apni situation ke liye nahi likha gaya."],
        ["Games free hain", "Na entry fee, na stake, na inaam. Points ki koi keemat nahi. Na kharid sakte ho, na bech sakte ho, na badal sakte ho."],
        ["Hum galat ho sakte hain", "Lessons, tests aur calculators mein galti ho sakti hai. Zaroori baat khud check karo. Tax aur kanoon ke liye professional se poochho. Sudhaar corrections page par likhe jaate hain."],
        ["Faisla aapka", "Trade karoge toh risk aapka apna hai."],
        ["Kanooni taur par hum kaun hain", <Todo key="t">legal naam, address aur governing law, owner ke lawyer se confirm karke.</Todo>],
      ],
    },
  },
  risk: {
    title: { en: "Risk, without small print", hinglish: "Risk, seedhi baat" },
    description: { en: "What can go wrong with crypto.", hinglish: "Crypto mein kya kya galat ho sakta hai." },
    legalDraft: true,
    blocks: {
      en: [
        ["The standard warning", RISK.en],
        ["You can lose all of it", "Prices can fall fast and stay down. With leverage, a small move can end the whole trade. Try it with pretend money in the simulator."],
        ["Help may not come", "If an exchange fails, is hacked or stops withdrawals, you may not get your money back."],
        ["The rules can change", "Crypto law and tax in India are still being decided. What is true today may not be true next year."],
        ["Practice is not proof", "A good score in our game or a calm month in the simulator does not mean you will do well with real money. We found no study showing that simulators improve real trading."],
        ["When to stop", "Do not use borrowed money, rent or fees. If trading is hurting your sleep, money or family, stop and talk to someone you trust."],
      ],
      hinglish: [
        ["Standard warning", RISK.hinglish, <span key="en" lang="en-IN">{RISK.en}</span>],
        ["Poora paisa jaa sakta hai", "Price tezi se gir sakta hai aur neeche hi reh sakta hai. Leverage ho toh chhota sa move bhi poora trade khatam kar deta hai. Simulator mein nakli paise se dekh lo."],
        ["Shayad madad na mile", "Exchange band ho jaaye, hack ho jaaye ya withdrawal rok de, toh paisa wapas na mile, aisa ho sakta hai."],
        ["Rules badal sakte hain", "India mein crypto ka kanoon aur tax abhi tay ho raha hai. Jo aaj sahi hai, agle saal shayad na ho."],
        ["Practice saboot nahi hai", "Game mein accha score ya simulator mein shaant mahina, iska matlab yeh nahi ki asli paise se bhi accha hoga. Humein aisi koi study nahi mili jo dikhaye ki simulator se asli trading sudharti hai."],
        ["Kab rukna hai", "Udhaar, kiraya ya fees ka paisa mat lagao. Trading se neend, paisa ya ghar par asar pad raha hai toh ruk jao, aur kisi bharose wale se baat karo."],
      ],
    },
  },
};

export function TrustView({ locale, page }: { locale: Locale; page: TrustPage }) {
  const p = trustPages[page];
  return (
    <article className="shell py-8 md:py-16">
      <h1 className="max-w-[16ch]">{p.title[locale]}</h1>
      <p className="mt-4 text-xl text-muted">{p.description[locale]}</p>
      {p.legalDraft && (
        <p className="mt-6 max-w-[66ch] rounded-md bg-raise px-4 py-3 font-semibold">
          {locale === "en" ? "Draft: a lawyer has not reviewed this page yet." : "Draft: yeh page abhi lawyer ne review nahi kiya hai."}
        </p>
      )}
      <div className="mt-10 md:mt-14">
        {p.blocks[locale].map(([heading, ...body]) => (
          <section key={heading} className="grid gap-3 border-t-2 border-rule py-7 md:grid-cols-[4fr_8fr] md:gap-10">
            <h2 className="text-2xl md:text-3xl">{heading}</h2>
            <div className="grid max-w-[62ch] gap-3">
              {body.map((b, i) => (
                <p key={i}>{b}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
