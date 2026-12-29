import type { Board } from "../board-types";
import { walkThrough } from "../walk";

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("A \"stable\" coin sits on one dollar for a long time, then falls off the line. ₹20,000 parked in it is ₹18,000 when the coin slips to 90 cents, and it keeps falling.", "Ek \"stable\" coin der tak ek dollar ki line par baitha rehta hai, phir gir jaata hai. 90 cent par ₹20,000 ke ₹18,000 bachte hain, aur coin girta rehta hai."),
    tag: "Example",
    flood: "red",
    art: {
      kit: "chart",
      chart: {
        alt: "",
        candles: walkThrough([1, 1.004, 0.998, 1.002, 0.97, 0.9, 0.62], 5, 41),
        levels: [{ price: 1, label: t("\"Always $1\"", "\"Hamesha $1\""), tone: "gold" }],
        marks: [{ at: 24, text: t("₹20,000 is now ₹18,000", "₹20,000 ab ₹18,000"), below: true }],
      },
      upto: [30],
    },
  },
  panels: [
    {
      part: 0,
      flood: "room",
      beats: [t("Bitcoin and Ether run on their own network.", "Bitcoin aur Ether apne khud ke network par chalte hain."), t("A token is built on someone else's network.", "Token kisi aur ke network par bana hota hai."), t("A stablecoin tries to stay at one dollar.", "Stablecoin ek dollar par tikne ki koshish karta hai."), t("A meme coin is a joke with a price.", "Meme coin ek mazaak hai, jiska price hai.")],
      alt: t("Four columns. Bitcoin and Ether stand under network coin, a made-up Project X under token, USDT under stablecoin and Dogecoin under meme coin. If a coin fits none of them, leave it.", "Chaar column. Bitcoin aur Ether network coin mein, ek farzi Project X token mein, USDT stablecoin mein aur Dogecoin meme coin mein. Kahin fit na ho to chhod do."),
      art: {
        kit: "bins",
        bins: [{ name: "Network coin", ink: "gold", say: t("has its own network", "apna network") }, { name: "Token", ink: "room", say: t("on another network", "doosre ka network") }, { name: "Stablecoin", ink: "up", say: t("aims at $1", "$1 ki koshish") }, { name: "Meme coin", ink: "down", say: t("a joke with a price", "mazaak ka price") }],
        items: [{ name: "Bitcoin", bin: 0, beat: 0 }, { name: "Ether", bin: 0, beat: 0 }, { name: "Project X", bin: 1, beat: 1 }, { name: "USDT", bin: 2, beat: 2 }, { name: "Dogecoin", bin: 3, beat: 3 }],
      },
    },
    {
      part: 1,
      flood: "night",
      kind: "try",
      words: "right",
      beats: [t("100 billion coins at ₹0.50 make ₹5,000 crore. A price of ₹100 needs 200 times that.", "₹0.50 ke 100 billion coin, yaani ₹5,000 crore. ₹100 ke liye 200 guna paisa chahiye.")],
      alt: t("A grid of 200 parts, each worth ₹5,000 crore. At ₹0.50 a coin only one part is lit. A price of ₹100 needs all 200, which is ₹10 lakh crore. A low price does not mean a coin is cheap.", "200 hisson ki grid, har ek ₹5,000 crore ka. ₹0.50 par sirf ek hissa jal raha hai. ₹100 ke price ke liye poore 200 chahiye, yaani ₹10 lakh crore. Chhota price matlab sasta nahi."),
      term: ["Market cap", t("price × number of coins, the coin's real size", "price × kul coin, yaani asli size")],
      hand: t("Drag the coin to ₹100", "Coin ko ₹100 tak kheencho"),
      tag: "Example",
      art: { kit: "field", cols: 20, rows: 10, cell: 0.5, grip: { label: t("Price of one coin", "Ek coin ka price"), min: 0.5, max: 100, start: 0.5, show: "₹{n}" }, words: { whole: t("₹100 needs all of this: ₹10 lakh crore", "₹100 ko yeh sab chahiye: ₹10 lakh crore"), yours: t("Filled so far", "Abhi tak bhara") } },
    },
    {
      part: 2,
      flood: "gold",
      beats: [t("20 of 100 coins are out. The other 80 arrive within two years, ready to sell.", "100 mein se 20 coin bahar hain. Baaki 80 do saal mein aayenge, bikne ko taiyaar.")],
      alt: t("100 squares for every coin that can ever exist. 20 are out today and 80 are still locked. Two years later those 80 have become possible new sellers.", "100 khaane, jitne coin kabhi ho sakte hain. Aaj 20 bahar hain aur 80 band. Do saal baad wahi 80 naye bechne wale ban sakte hain."),
      hand: t("Tap: jump two years ahead", "Tap karo: do saal aage"),
      tag: "Example",
      art: {
        kit: "count",
        total: 100,
        unit: t("coins that can ever exist", "coin kul mila ke"),
        sets: [
          { name: t("Today", "Aaj"), parts: [{ n: 20, ink: "gold", word: t("out now", "bahar") }, { n: 80, ink: "grey", word: t("still locked", "abhi band") }] },
          { name: t("In two years", "Do saal baad"), parts: [{ n: 20, ink: "gold", word: t("out before", "pehle se bahar") }, { n: 80, ink: "down", word: t("new, ready to sell", "naye, bikne ko taiyaar") }] },
        ],
      },
    },
    {
      part: 3,
      flood: "green",
      words: "right",
      beats: [t("You sell a coin.", "Tumne ek coin becha."), t("You park in USDT. That counts as a sale, so tax can apply.", "USDT mein park kiya. Yeh bechna gina jaata hai, tax ban sakta hai."), t("From there you buy the next coin.", "Wahin se agla coin khareeda.")],
      alt: t("Three steps in a line: sell a coin, park the money in USDT, buy the next coin. Tax can apply at the second step, although no rupee reached your bank.", "Teen kadam: coin becho, USDT mein park karo, agla coin lo. Tax doosre kadam par hi ban sakta hai, bank mein ek rupaya aaye bina."),
      art: { kit: "road", stops: [{ name: t("Sell a coin", "Coin becho") }, { name: t("Park in USDT", "USDT mein park"), say: t("tax can apply here", "tax yahin ban sakta hai"), ink: "down" }, { name: t("Buy the next", "Agla coin lo") }] },
    },
    {
      part: 4,
      flood: "red",
      kind: "mistake",
      beats: [t("Parking money without asking what is behind the coin. You lose without a single trade.", "Bina pooche park karna ki peeche rakha kya hai. Trade kiya nahi, paisa gaya.")],
      alt: t("₹20,000 parked in a stablecoin. When the coin slips 10%, to 90 cents, ₹18,000 is left, without a single trade.", "₹20,000 stablecoin mein park. Coin 10% gir ke 90 cent par aaya to ₹18,000 bache, bina ek bhi trade ke."),
      hand: t("Drag: let the \"stable\" coin slip", "Kheencho: \"stable\" coin ko girne do"),
      tag: "Example",
      art: { kit: "stacks", top: 20_000, stacks: [{ name: t("left of ₹20,000", "₹20,000 mein se bache"), ink: "gold", at: [20_000] }], sum: "fall", grip: { label: t("Falls below $1 by", "$1 se kitna neeche"), min: 0, max: 60, start: 10, show: "{n}%" } },
    },
  ],
});
export default board;
