import type { Locale } from "@/lib/contracts";

/**
 * The first moment of each PRO lesson. Made only from what is public in course.json (title, promise, opening, list)
 * and from sums anybody can do. Nothing from the closed lesson text belongs in this file.
 */
export function proWords(locale: Locale) {
  const t = (e: string, h: string) => (locale === "hinglish" ? h : e);
  const tag = t("Example, not real prices", "Example, asli price nahi");
  return {
    rent: {
      set: t("You were right: the coin did not fall. Pull through one month.", "Tum sahi the: coin gira nahi. Ek mahina kheencho."),
      hand: t("Day", "Din"),
      coin: t("The coin", "Coin"),
      you: t("Your money", "Tumhara paisa"),
      later: t("The price is where it was. ₹1,000 of yours is gone. Nobody robbed you.", "Price wahin ka wahin. Tumhare ₹1,000 gaye. Kisi ne loota nahi."),
      ask: t("What did you pay for?", "Paisa kis cheez ka kata?"),
      go: t("What the lesson covers", "Lesson mein kya hai"),
      tag,
      alt: t("One flat month. The coin stays at ₹10,000, your money goes down in small steps to ₹9,000.", "Ek seedha mahina. Coin ₹10,000 par, tumhara paisa chhote kadmon mein ₹9,000 tak."),
    },
    twins: {
      set: t("Two rallies. Pull both and find the difference.", "Do rally. Dono kheencho aur fark dhoondho."),
      hand: t("Both charts", "Dono chart"),
      names: [t("New traders pile in", "Naye log aa rahe"), t("Trapped sellers run", "Phanse seller nikal rahe")],
      later: t("Candle for candle the same. The people inside are not.", "Candle dar candle judwa. Andar ke log alag."),
      ask: t("Which one goes on?", "Aage kaunsi chalegi?"),
      go: t("What the lesson covers", "Lesson mein kya hai"),
      tag,
      alt: t("The same rising chart twice. In one, new traders are coming in. In the other, trapped sellers are buying their way out.", "Ek hi chadhta chart do baar. Ek mein naye log aa rahe hain, doosre mein phanse seller khareed ke nikal rahe hain."),
    },
    wall: {
      set: t("A huge buy order, right below the price. It looks like a floor.", "Price ke theek neeche bahut bada buy order. Farsh jaisa lagta hai."),
      hand: t("Lean on it", "Us par khade ho jao"),
      price: t("Price", "Price"),
      orders: t("Buyers waiting", "Wait karte khareedaar"),
      later: t("Two seconds later it is gone. No noise, no warning.", "Do second baad farsh hi gayab. Koi awaaz tak nahi."),
      ask: t("Was it ever real?", "Kabhi asli tha bhi?"),
      go: t("What the lesson covers", "Lesson mein kya hai"),
      tag,
      alt: t("Buy orders below the price as bars. One is far larger than all others, and then it disappears.", "Price ke neeche buy order. Ek baaki sab se bahut bada, aur phir gayab."),
    },
    wild: {
      set: t("A calm day. Everybody is a careful trader. Pull the next ten minutes.", "Shaant din. Sab samajhdaar trader hain. Agle das minute kheencho."),
      hand: t("Minutes", "Minute"),
      later: t("−10%, in one candle. The app starts to lag.", "−10%, ek hi candle mein. App atak raha hai."),
      ask: t("What was your plan made of?", "Plan mein kitna dum tha?"),
      go: t("What the lesson covers", "Lesson mein kya hai"),
      tag,
      alt: t("Twenty small calm candles, then one candle that falls 10%.", "Bees chhoti shaant candle, phir ek candle jo 10% girti hai."),
    },
    three: {
      set: t("One coin, one moment, three charts. Ask each of them.", "Ek coin, ek pal, teen chart. Teeno se poochho."),
      picks: [t("Big chart", "Bada chart"), t("Middle chart", "Beech wala"), t("Small chart", "Chhota chart")],
      says: [t("\"Up.\"", "\"Upar.\""), t("\"No idea.\"", "\"Pata nahi.\""), t("\"Down.\"", "\"Neeche.\"")],
      none: t("Who do you ask first?", "Pehle kisse poochhoge?"),
      later: t("Three charts, three answers. And you have to decide.", "Teen chart, teen jawaab. Aur faisla tumhe lena hai."),
      ask: t("Which one is allowed to say no?", "\"Nahi\" bolne ka haq kiska?"),
      go: t("What the lesson covers", "Lesson mein kya hai"),
      tag,
      alt: t("Three charts of the same coin: the big one rises, the middle one goes sideways, the small one falls.", "Ek coin ke teen chart: bada chadhta hai, beech wala seedha, chhota girta hai."),
    },
    half: {
      set: t("Ten coins at ₹100. At ₹110 you sold half. Feels wonderful. Now pull the price on.", "Das coin ₹100 par. ₹110 par aadha becha. Dil khush. Ab price aage kheencho."),
      hand: t("The price goes to", "Price gaya"),
      all: t("Kept it all", "Sab pakda"),
      sold: t("Sold half", "Aadha becha"),
      later: t("₹130. Selling half made ₹100 less.", "₹130. Aadha bechne se ₹100 kam bane."),
      ask: t("Was it worth it?", "Sauda sahi tha?"),
      go: t("What the lesson covers", "Lesson mein kya hai"),
      tag: t("Example, before costs", "Example, kharche se pehle"),
      alt: t("Two ways out of the same trade. At ₹130 keeping all makes ₹300 and selling half ₹200. Back at ₹100 it is ₹0 against ₹50.", "Ek hi trade ke do exit. ₹130 par sab pakda to ₹300, aadha becha to ₹200. Wapas ₹100 par ₹0 aur ₹50."),
    },
    apart: {
      set: t("A trade that made money. You are proud of it. Open it.", "Ek trade jisme paisa bana. Tum khush ho. Ise kholo."),
      hand: t("Look closer", "Aur paas se dekho"),
      made: t("Profit", "Fayda"),
      of: [[t("Entry", "Entry"), t("late", "late")], [t("Size", "Size"), t("too big", "zyada bada")], [t("The rise", "Chadhaai"), t("news luck", "news ki kismat")]],
      later: t("Two mistakes and some luck. And you were about to do it again.", "Do galti aur thodi kismat. Aur tum ise dohrane wale the."),
      ask: t("What did this win teach you?", "Is jeet ne kya sikhaya?"),
      go: t("What the lesson covers", "Lesson mein kya hai"),
      tag: t("Example", "Example"),
      alt: t("A winning trade. Opened up, it shows a late entry, a size that was too big, and luck with a piece of news.", "Ek jeeta hua trade. Kholo to late entry, zyada bada size, aur news ki kismat nikalti hai."),
    },
    book: {
      set: t("Your last 30 trades: +₹650. All fine? Sort them.", "Pichhle 30 trade: +₹650. Sab theek? Inhe baanto."),
      hand: t("Sort by setup", "Setup ke hisaab se baanto"),
      all: t("Together", "Kul"),
      later: t("Setup C has been eating your profit. The total never told you.", "Setup C chupke se fayda kha raha tha. Total ne bataya hi nahi."),
      ask: t("Which one is yours?", "Tumhara kaunsa hai?"),
      go: t("What the lesson covers", "Lesson mein kya hai"),
      tag: t("Example", "Example"),
      alt: t("Three setups: A +₹1,200, B +₹900, C −₹1,450. Together +₹650.", "Teen setup: A +₹1,200, B +₹900, C −₹1,450. Kul +₹650."),
    },
  };
}
export type ProWords = ReturnType<typeof proWords>;
