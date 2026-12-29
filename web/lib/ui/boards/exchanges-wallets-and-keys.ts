import type { Board } from "../board-types";

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("A frozen exchange. Your screen still shows ₹50,000, but the amount you can take out is ₹0. A balance on an exchange is a promise, not coins in your hand.", "Exchange freeze ho gaya. Screen par ab bhi ₹50,000 dikhte hain, par nikaal sakte ho ₹0. Exchange ka balance ek vaada hai, haath mein rakha coin nahi."),
    tag: "Example",
    art: { kit: "stacks", top: 50_000, stacks: [{ name: t("on your screen", "screen par"), ink: "gold", at: [50_000] }, { name: t("you can take out", "nikaal sakte ho"), ink: "down", at: [50_000, 0], note: [t("normal day", "aam din"), t("exchange frozen", "exchange freeze")] }] },
  },
  panels: [
    {
      part: 0,
      flood: "room",
      words: "right",
      beats: [t("On an exchange you hold a company's promise. It can break.", "Exchange par tumhare paas company ka vaada hai. Woh toot sakta hai."), t("In your own wallet you hold the key. You can lose it.", "Apne wallet mein chaabi tumhare paas hai. Woh kho sakti hai.")],
      alt: t("Two columns. Coins on an exchange are lost by a hack, a freeze or a failed company. Coins in your own wallet are lost when the secret words are lost or shown to someone. Neither is safe; they fail differently.", "Do column. Exchange par coin hack, freeze ya company band hone se jaate hain. Apne wallet mein tab jaate hain jab shabd kho jaayein ya kisi ko dikh jaayein. Safe koi nahi, dono alag tareeke se tootte hain."),
      term: ["Wallet", t("an app or device that keeps the key to your coins", "app ya device jo tumhare coin ki chaabi rakhta hai")],
      art: {
        kit: "bins",
        bins: [{ name: "Exchange", ink: "gold", say: t("a promise", "ek vaada") }, { name: t("Your wallet", "Apna wallet"), ink: "up", say: t("a key", "ek chaabi") }],
        items: [{ name: "Hack", bin: 0, beat: 0 }, { name: "Freeze", bin: 0, beat: 0 }, { name: t("Company fails", "Company band"), bin: 0, beat: 0 }, { name: t("Words lost", "Shabd kho gaye"), bin: 1, beat: 1 }, { name: t("Words shown", "Shabd dikha diye"), bin: 1, beat: 1 }],
      },
    },
    {
      part: 1,
      flood: "gold",
      kind: "try",
      beats: [t("The exchange freezes tomorrow. How much of your ₹50,000 is stuck?", "Kal exchange freeze hua. ₹50,000 mein se kitna atka?")],
      alt: t("₹50,000 drawn as 50 squares of ₹1,000. With everything on the exchange, a freeze locks all 50. With ₹15,000 there and ₹35,000 in your own wallet, it locks 15.", "₹50,000, yaani ₹1,000 ke 50 khaane. Sab exchange par ho to freeze mein poore 50 atke. ₹15,000 wahan aur ₹35,000 apne wallet mein ho to sirf 15 atke."),
      hand: t("Tap: split the money", "Tap karo: paisa baanto"),
      tag: "Example",
      art: {
        kit: "count",
        total: 50,
        unit: t("squares of ₹1,000 each", "khaane, har ek ₹1,000"),
        sets: [
          { name: t("All on the exchange", "Sab exchange par"), parts: [{ n: 50, ink: "down", word: t("stuck: ₹50,000", "atka: ₹50,000") }] },
          { name: t("Split", "Baanta hua"), parts: [{ n: 15, ink: "down", word: t("stuck: ₹15,000", "atka: ₹15,000") }, { n: 35, ink: "up", word: t("in your wallet: ₹35,000", "apne wallet mein: ₹35,000") }] },
        ],
      },
    },
    {
      part: 2,
      flood: "red",
      kind: "mistake",
      words: "right",
      beats: [t("Giving the 12 words to someone who asks. Whoever has them has your coins.", "Maangne par 12 shabd de dena. Jiske paas shabd, uske paas coin.")],
      alt: t("Three made-up messages ask for the 12 words: a support person, an airdrop page and a friend. Every one of them is theft. Nobody honest ever needs your words.", "Teen farzi message 12 shabd maangte hain: support wala, airdrop page aur ek dost. Teeno chori hain. Sahi aadmi ko tumhare shabd kabhi nahi chahiye."),
      term: [t("12 words", "12 shabd"), t("the secret list a wallet gives you. It opens everything.", "wallet ki secret list. Isse sab khul jaata hai.")],
      hand: t("Tap a message to see what is wrong", "Message par tap karo, gadbad dekho"),
      tag: "Example",
      art: {
        kit: "phone",
        from: t("Three messages, one goal", "Teen message, ek hi maqsad"),
        messages: [
          { who: "Support", text: t("Your wallet is blocked. Send your 12 words to unlock it.", "Aapka wallet block hai. Kholne ke liye 12 shabd bhejo."), tell: t("Real support never asks for your words.", "Asli support shabd kabhi nahi maangta.") },
          { who: "Airdrop", text: t("Enter your 12 words to claim your free coins.", "Free coin lene ke liye 12 shabd daalo."), tell: t("A gift never needs the key.", "Tohfe ke liye chaabi nahi lagti.") },
          { who: t("A friend", "Ek dost"), text: t("Send me your words, I'll keep a copy safe.", "Shabd bhej de, main copy sambhal ke rakhunga."), tell: t("Two paper copies, both yours. Nobody else.", "Kaagaz par do copy, dono tumhari. Aur koi nahi.") },
        ],
        tap: t("What is wrong here?", "Yahan gadbad kya hai?"),
      },
    },
    {
      part: 3,
      flood: "night",
      beats: [t("First, a password you use nowhere else.", "Pehle, password jo kahin aur use nahi kiya."), t("Two-step login from an app. SMS goes to whoever has your SIM.", "Two-step login app se. SMS usko jaata hai jiske paas SIM hai."), t("An alert for every withdrawal.", "Har baar paisa nikalne par alert."), t("A bookmark, because ads can lead to fake copies.", "Site ka bookmark, kyunki ad nakli site par le ja sakta hai.")],
      alt: t("A list of four locks, ticked one by one: a unique password, two-step login from an app instead of SMS, withdrawal alerts, and a bookmark for the real site. It takes about fifteen minutes.", "Chaar taalon ki list, ek ek karke tick: alag password, SMS ki jagah app wala two-step login, withdrawal alert, aur asli site ka bookmark. Lagbhag pandrah minute ka kaam."),
      art: {
        kit: "sheet",
        title: t("Four locks, in order", "Chaar taale, isi order mein"),
        rows: [{ left: "Password", right: t("used nowhere else", "sirf yahan ka") }, { left: "Two-step login", right: t("app, not SMS", "app se, SMS nahi") }, { left: t("Withdrawals", "Paisa nikalna"), right: t("alert on", "alert chalu") }, { left: t("The site", "Site"), right: "bookmark" }],
        mark: [0, 1, 2, 3].map((i) => ({ beat: i, rows: [i], as: "tick" as const })),
      },
    },
    {
      part: 4,
      flood: "room",
      words: "right",
      beats: [t("Copy the address. Check the first four and last four characters.", "Address copy karo. Pehle chaar aur aakhri chaar akshar milao."), t("Match the network name on both screens.", "Dono screen par network ka naam milao."), t("Send a small test and wait until it arrives.", "Chhota test bhejo, pahunchne do."), t("Only then send the rest. There is no undo.", "Tab baaki bhejo. Undo nahi hai.")],
      alt: t("Four steps before a transfer: check the address, match the network, send a small test, send the rest. It ends in two branches: on the right network the coins arrive, on the wrong one they may be gone.", "Bhejne se pehle chaar kadam: address milao, network milao, chhota test bhejo, phir baaki. Aakhir mein do raaste: sahi network par coin pahunchta hai, galat par gaya samjho."),
      term: ["Network", t("the route a coin travels on; both sides must support it", "coin ka raasta; dono taraf wahi hona chahiye")],
      art: { kit: "road", stops: [{ name: "Address", say: t("first 4, last 4", "pehle 4, aakhri 4") }, { name: "Network", say: t("same on both", "dono par same") }, { name: t("Small test", "Chhota test") }, { name: t("The rest", "Baaki") }], ends: [{ name: t("right network", "sahi network"), value: t("Arrives", "Pahuncha"), ink: "up" }, { name: t("wrong network", "galat network"), value: t("Can be lost", "Kho sakta hai"), ink: "down" }] },
    },
  ],
});
export default board;
