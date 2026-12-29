import type { Board } from "../board-types";

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("One whole Bitcoin drawn as 16,000 small points. At ₹80,00,000 a coin, ₹500 buys exactly one of them.", "Ek poora Bitcoin, 16,000 chhote khaanon mein. Coin ₹80,00,000 ka ho to ₹500 mein bas ek khaana milta hai."),
    hand: t("Drag: put in more rupees", "Kheencho: aur rupaye daalo"),
    tag: "Example",
    art: { kit: "field", cols: 160, rows: 100, cell: 500, grip: { label: t("You pay", "Tum dete ho"), min: 500, max: 8_000_000, start: 500, show: "₹{n}" }, words: { whole: t("One whole Bitcoin: ₹80,00,000", "Ek poora Bitcoin: ₹80,00,000"), yours: t("Yours", "Tumhara") } },
  },
  panels: [
    {
      part: 0,
      flood: "room",
      beats: [t("Bitcoin is one public list: who holds how much.", "Bitcoin ek khuli list hai: kiske paas kitna hai."), t("You buy, and one new line appears on every copy.", "Tumne khareeda, aur har copy mein ek nayi line judi."), t("Bought in an app? Then the line usually has the app's name.", "App se liya? To line mein aksar app ka naam hota hai.")],
      alt: t("Three copies of the same list on three computers. A new line for 0.0000625 BTC is written into all of them. On the front copy, the name on that line is the app's, not yours.", "Ek hi list ki teen copy, teen computer par. 0.0000625 BTC ki nayi line teeno mein likhi jaati hai. Saamne wali copy mein us line par app ka naam hai, tumhara nahi."),
      tag: "Example",
      art: { kit: "ledger", head: [t("Who", "Kaun"), "BTC"], rows: [["bc1q…7k", "0.41"], ["bc1q…x2", "2.08"], ["bc1p…9d", "0.0031"]], mine: [t("You", "Tum"), "0.0000625"], other: t("The app", "App"), note: t("Thousands of copies, all the same", "Hazaaron copy, sab ek jaisi") },
    },
    {
      part: 1,
      flood: "night",
      words: "right",
      beats: [t("Sellers name the least they'll take. Buyers name the most they'll pay.", "Seller: isse kam nahi lunga. Buyer: isse zyada nahi dunga."), t("Two people agree. That deal is the price you see.", "Do log maan gaye. Wahi sauda screen ka price hai."), t("It's only their last deal. The next one can be different.", "Yeh bas pichhla sauda hai. Agla alag ho sakta hai.")],
      alt: t("An order book. Sellers wait at ₹101, ₹102 and ₹103, buyers at ₹99, ₹98 and ₹97, with a gap between them. The nearest two agree on ₹100, and ₹100 becomes the last price.", "Order book. Seller ₹101, ₹102 aur ₹103 par, buyer ₹99, ₹98 aur ₹97 par, beech mein gap. Sabse paas wale do ₹100 par maan jaate hain, aur ₹100 last price ban jaata hai."),
      tag: "Example",
      art: { kit: "queue", buyers: [99, 98, 97], sellers: [101, 102, 103], deal: 100, words: { buyers: t("Buyers", "Buyer"), sellers: t("Sellers", "Seller"), gap: t("No deal yet", "Abhi sauda nahi"), last: t("the last price", "last price"), next: t("until the next deal", "agle saude tak") } },
    },
    {
      part: 2,
      flood: "gold",
      kind: "try",
      beats: [t("Big order, few sellers: you climb to the dearer ones, and the price climbs with you.", "Bada order, kam seller: tum mehnge seller tak chadhte ho, aur price bhi.")],
      alt: t("Three sellers: 10 coins at ₹100, 5 at ₹101 and 20 at ₹103. An order for 16 coins takes the first two completely and one coin at ₹103. It costs ₹1,608, or ₹100.50 each, and the last price is now ₹103.", "Teen seller: 10 coin ₹100 par, 5 coin ₹101 par, 20 coin ₹103 par. 16 coin ka order pehle do poore le leta hai aur ek coin ₹103 par. Kul ₹1,608, yaani ₹100.50 ek ka, aur last price ab ₹103."),
      hand: t("Drag your order. Watch the price.", "Apna order kheencho. Price dekho."),
      tag: "Example",
      art: { kit: "book", rows: [{ price: 100, coins: 10 }, { price: 101, coins: 5 }, { price: 103, coins: 20 }], grip: { label: t("You want", "Tumhe chahiye"), min: 1, max: 35, start: 16, show: t("{n} coins", "{n} coin") }, words: { last: t("Last price", "Last price"), pay: t("You pay", "Tum dete ho"), each: t("₹{n} each", "₹{n} ek ka"), left: t("{n} left", "{n} bache") } },
    },
    {
      part: 4,
      flood: "green",
      words: "right",
      beats: [t("₹5,000 in at ₹100. Price moves ₹10, up or down.", "₹5,000 lagaye ₹100 par. Price ₹10 hila, upar ya neeche."), t("Costs take ₹15 either way.", "Kharcha dono taraf ₹15."), t("Tax takes a bite of the win only. Right half the time is not enough.", "Tax sirf jeet se katta hai. Aadhi baar sahi hona kaafi nahi.")],
      alt: t("Two results of the same ₹10 move. The win starts at ₹500, loses ₹15 to costs and about ₹156 to tax, and ends at ₹329. The loss starts at ₹500, adds ₹15 of costs, and ends at ₹515.", "Ek jaisi ₹10 ki chaal, do natije. Jeet ₹500 se shuru, ₹15 kharcha aur lagbhag ₹156 tax ke baad ₹329. Haar ₹500 se shuru, ₹15 kharcha jodkar ₹515."),
      tag: "Example",
      art: { kit: "stacks", top: 540, stacks: [{ name: t("₹10 up: you keep", "₹10 upar: jeb mein"), ink: "up", at: [500, 485, 329], note: [t("before costs", "kharche se pehle"), t("after costs", "kharche ke baad"), t("after costs and tax", "kharche, tax ke baad")] }, { name: t("₹10 down: you lose", "₹10 neeche: gaya"), ink: "down", at: [500, 515], note: [t("before costs", "kharche se pehle"), t("after costs", "kharche ke baad")] }] },
    },
    {
      part: 5,
      flood: "red",
      kind: "mistake",
      beats: [t("Thinking the biggest coin can't fall far. Bitcoin once fell 84%.", "Yeh sochna ki sabse bada coin zyada nahi girega. Bitcoin ek baar 84% gira tha.")],
      alt: t("₹10,000 put into Bitcoin at its peak. After the 84% fall to the low of December 2018, ₹1,594 was left.", "₹10,000 choti par Bitcoin mein lagaye. December 2018 ke low tak Bitcoin 84% gira, aur ₹1,594 bache."),
      hand: t("Drag the fall", "Giraawat kheencho"),
      tag: t("Bitcoin, low in December 2018", "Bitcoin, low December 2018"),
      art: { kit: "stacks", top: 10_000, stacks: [{ name: t("left of ₹10,000", "₹10,000 mein se bache"), ink: "gold", at: [10_000] }], sum: "fall", grip: { label: t("Fall", "Giraawat"), min: 0, max: 84.06, step: 0.01, start: 84.06, show: "{n}%" } },
    },
  ],
});
export default board;
