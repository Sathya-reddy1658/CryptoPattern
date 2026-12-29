import type { Board } from "../board-types";

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("₹50,000 borrowed at 3% a month and traded with. After three bad months the account holds ₹35,000 and the debt is ₹54,500. You are ₹19,500 short.", "₹50,000 udhaar, 3% mahina, aur usi se trade. Teen kharab mahine baad account mein ₹35,000 aur udhaar ₹54,500. ₹19,500 kam pad gaye."),
    tag: "Example",
    flood: "red",
    art: { kit: "stacks", top: 54_500, stacks: [{ name: t("your account", "tumhara account"), ink: "gold", at: [50_000, 35_000], note: [t("on day one", "pehle din"), t("after 3 bad months", "3 kharab mahine baad")] }, { name: t("your debt", "tumhara udhaar"), ink: "down", at: [50_000, 54_500], note: [t("on day one", "pehle din"), t("after 3 months", "3 mahine baad")] }] },
  },
  panels: [
    {
      part: 0,
      flood: "night",
      beats: [t("From ₹35,000, living costs come first: ₹27,000.", "₹35,000 mein se pehle ghar ka kharcha: ₹27,000."), t("Then safety money, until three months of expenses are saved.", "Phir bachaav ka paisa, jab tak teen mahine ka kharcha na jude."), t("Trading gets the last ₹2,000, money you can live without.", "Trading ko aakhri ₹2,000, jiske bina kaam chal jaaye.")],
      alt: t("A salary of ₹35,000 in three columns. ₹27,000 goes to rent, food, travel and family, ₹6,000 to safety money, ₹2,000 to learning to trade. Trading is filled last.", "₹35,000 ki salary teen column mein. ₹27,000 kiraya, khaana, aana jaana aur ghar, ₹6,000 bachaav, ₹2,000 trading seekhna. Trading sabse aakhir mein."),
      tag: "Example",
      art: {
        kit: "bins",
        bins: [{ name: t("Living", "Kharcha"), ink: "plain", say: "₹27,000" }, { name: t("Safety", "Bachaav"), ink: "up", say: "₹6,000" }, { name: "Trading", ink: "gold", say: "₹2,000" }],
        items: [{ name: t("Rent", "Kiraya"), bin: 0, beat: 0 }, { name: t("Food", "Khaana"), bin: 0, beat: 0 }, { name: "Travel", bin: 0, beat: 0 }, { name: t("Family", "Ghar"), bin: 0, beat: 0 }, { name: t("3 months", "3 mahine"), bin: 1, beat: 1 }, { name: t("Learning", "Seekhna"), bin: 2, beat: 2 }],
      },
    },
    {
      part: 1,
      flood: "red",
      kind: "mistake",
      words: "right",
      beats: [t("Trading with a loan. Month one adds ₹1,500 before you earn anything.", "Loan se trade karna. Pehla mahina hi ₹1,500 jod deta hai."), t("Month two adds another ₹1,500. It doesn't care about a flat market.", "Doosra mahina, phir ₹1,500. Market sideways ho tab bhi."), t("Month three: you owe ₹54,500. The account is down to ₹35,000.", "Teesra mahina: ₹54,500 dena hai. Account mein ₹35,000 hain.")],
      alt: t("A statement for a ₹50,000 loan at 3% a month. Interest of ₹1,500 is added three times, so ₹54,500 is owed. The trading account holds ₹35,000, which is ₹19,500 too little.", "₹50,000 ke loan ka hisaab, 3% mahina. ₹1,500 byaaj teen baar judta hai, dena hai ₹54,500. Trading account mein ₹35,000 hain, ₹19,500 kam."),
      tag: "Example",
      art: {
        kit: "sheet",
        title: t("The loan", "Loan ka hisaab"),
        rows: [{ left: t("Borrowed", "Udhaar liya"), right: "₹50,000" }, { left: t("Interest, month 1", "Byaaj, mahina 1"), right: "+₹1,500", ink: "down" }, { left: t("Interest, month 2", "Byaaj, mahina 2"), right: "+₹1,500", ink: "down", beat: 1 }, { left: t("Interest, month 3", "Byaaj, mahina 3"), right: "+₹1,500", ink: "down", beat: 2 }, { left: t("Left in the account", "Account mein bacha"), right: "₹35,000", beat: 2 }],
        mark: [{ beat: 2, rows: [4], as: "ring" }],
        total: { name: t("You owe", "Dena hai"), at: ["₹51,500", "₹53,000", "₹54,500"], ink: ["down"] },
      },
    },
    {
      part: 3,
      flood: "room",
      kind: "try",
      beats: [t("If they wrote to you first, the answer is no.", "Usne pehle message kiya, to jawaab hai nahi.")],
      alt: t("Three made-up messages from strangers: a wrong number, an analyst from a group, and someone who promises to recover lost money. All three contacted you first, and that alone is reason enough to say no.", "Ajnabiyon ke teen farzi message: galat number, group ka analyst, aur dooba paisa wapas dilane wala. Teeno ne pehle likha, mana karne ke liye itna hi kaafi hai."),
      hand: t("Tap a message to see the warning sign", "Message par tap karo, khatre ka nishaan dekho"),
      tag: "Example",
      art: {
        kit: "phone",
        from: t("New messages", "Naye message"),
        messages: [
          { who: t("Wrong number", "Galat number"), text: t("Sorry, wrong number! You seem nice. Do you invest?", "Sorry, galat number! Aap achhe lage. Invest karte ho?"), tell: t("They wrote first, then turned to money.", "Pehle unhone likha, phir baat paise par aayi.") },
          { who: "Analyst", text: t("Install our app from this link. Only today.", "Is link se hamari app install karo. Sirf aaj."), tell: t("An app from a link, and a hurry.", "Link se app, aur upar se jaldi.") },
          { who: t("Recovery expert", "Recovery expert"), text: t("I can get your lost money back. Pay a small fee first.", "Dooba paisa wapas dila dunga. Pehle chhoti si fees."), tell: t("Money first is always the trick.", "Pehle paisa maangna hi chaal hai.") },
        ],
        tap: t("What gives it away?", "Pakda kaise jaaye?"),
      },
    },
    {
      part: 4,
      flood: "gold",
      words: "right",
      beats: [t("The next trade does not know that you lost. Losses come in rows by luck alone.", "Agla trade nahi jaanta ki pichhla haara tha. Lagataar loss kismat se bhi aate hain.")],
      alt: t("100 random wins and losses, half and half by chance, with the longest run marked. Every result stands alone. Trying to win a loss back is how ₹2,000 becomes ₹20,000.", "100 random jeet aur haar, sirf kismat se, sabse lambi line par nishaan. Har result akela hai. Wapas jeetne ke chakkar mein ₹2,000 ka ₹20,000 ban jaata hai."),
      hand: t("Run another hundred", "Sau aur chalao"),
      tag: t("Pure chance, not a strategy", "Sirf kismat, strategy nahi"),
      art: { kit: "toss", words: { run: t("Longest run: {n}", "Lagataar: {n}"), again: t("Run it again", "Phir se chalao"), heads: t("wins", "jeet"), tails: t("losses", "haar") } },
    },
  ],
});
export default board;
