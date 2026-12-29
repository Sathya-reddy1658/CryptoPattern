import type { Locale } from "@/lib/contracts";

/** Words for the parts of the home page that can be touched. The headlines and the rest come from content/<locale>/copy/home.json. */
export const homeWords = {
  en: {
    inside: "What is inside",
    insideItems: { signals: "Signals", lessons: "40 lessons", patterns: "45 patterns", paper: "Paper trading" },
    terminal: { scrub: "Trade", stop: "Stop", risk: "Stop at {stop}, {away} below the entry. To risk ₹500, the trade is {size}.", grab: "Drag the chart to move through the trade." },
    board: {
      sub: "Six rooms, one house. Pick a door.",
      noSignal: "No signal to show right now.",
      task: "Mark up and down candles on today's chart",
      taskDone: "Lit. That is how the climb works.",
      other: "Another pattern",
      turn: "Turn it",
      dial: "Leverage",
      wipe: "A fall of about {move} ends the trade.",
      proLine: "Every signal while it's still open.",
      paper: { title: "Paper trading", line: "Real prices. Virtual money.", start: "Try a trade of 1,000 virtual USDT", in: "In at {price}", result: "Right now, before fees", again: "Close it", open: "Open the full screen", wait: "Waiting for the live price", live: "Live", last: "Last price" },
    },
    signals: { rest: "Also on the board", paper: "Practise on paper" },
    steps: { path: "One signal, three steps", build: "Draw the pattern", price: "Move the price", parts: ["Pole", "Flag", "Breakout"], profit: "Result after fees", size: "₹22,700 trade, ₹500 at risk", paper: "Practise it on paper", next: "Next step", seen: "The setup from the lesson, now as a signal." },
    wall: { open: "Open this pattern", cases: "{n} real cases tested", above: "Did better than random entries.", below: "Did not do better than random entries.", few: "Too few cases to judge.", left: "Turn left", right: "Turn right", model: "Clean model, not real prices" },
    record: { pick: "Touch a trade to see it.", loading: "Loading the record" },
    dial: { ends: "Forced exit at {price}", gone: "A fall of {move} and it's over", one: "With 1x there is no forced exit.", bad: "Write a number, like 500" },
    pro: { switchLabel: "Price" },
    behind: {
      proof: ["The whole story, and what we got wrong, is on the About page.", "{below} of 45 patterns did not do better than random entries. We published every one.", "We're not registered with SEBI and we don't sell advice. Everything here is for education."],
      links: ["About us", "Read the test", "What can go wrong"],
    },
    safe: {
      prompt: "Three fake messages. Tap each one to block it.",
      fakes: [
        { from: "Crypto Pattern Support", text: "Hello dear, you are selected for our VIP group. Reply YES today." },
        { from: "CP Withdrawal Desk", text: "Your profit is ready. Send the OTP to release ₹48,000." },
        { from: "Crypto Pattern Official", text: "100% sure signal. Double your money in 7 days." },
      ],
      block: "Block",
      blocked: "Not us",
      example: "Made-up scam",
      all: "All three blocked. Do the same with the real ones.",
    },
  },
  hinglish: {
    inside: "Andar kya hai",
    insideItems: { signals: "Signals", lessons: "40 lessons", patterns: "45 patterns", paper: "Paper trading" },
    terminal: { scrub: "Trade", stop: "Stop", risk: "Stop {stop} par, entry se {away} neeche. ₹500 risk ke liye trade {size} ka.", grab: "Trade aage peeche karne ke liye chart kheencho." },
    board: {
      sub: "Chhe kamre, ek ghar. Koi bhi darwaza chuno.",
      noSignal: "Abhi dikhane ke liye koi signal nahi.",
      task: "Aaj ke chart par upar aur neeche wali candle pehchaano",
      taskDone: "Jal gayi. Climb aise hi chalta hai.",
      other: "Doosra pattern",
      turn: "Ghumao",
      dial: "Leverage",
      wipe: "Lagbhag {move} girte hi trade khatam.",
      proLine: "Har signal, jab woh khula ho tab.",
      paper: { title: "Paper trading", line: "Price asli. Paisa virtual.", start: "1,000 virtual USDT ka trade try karo", in: "Entry {price}", result: "Abhi ka result, fees se pehle", again: "Band karo", open: "Poori screen kholo", wait: "Live price aa raha hai", live: "Live", last: "Aakhri price" },
    },
    signals: { rest: "Board par aur bhi", paper: "Paper par practice karo" },
    steps: { path: "Ek signal, teen step", build: "Pattern banao", price: "Price hilao", parts: ["Pole", "Flag", "Breakout"], profit: "Fees ke baad result", size: "₹22,700 ka trade, ₹500 risk", paper: "Paper par practice karo", next: "Agla step", seen: "Lesson wala setup, ab signal ban ke." },
    wall: { open: "Yeh pattern kholo", cases: "{n} asli case test kiye", above: "Bina soche entry se behtar raha.", below: "Bina soche entry se behtar nahi raha.", few: "Faisle ke liye case bahut kam.", left: "Baayein ghumao", right: "Daayein ghumao", model: "Saaf model, asli price nahi" },
    record: { pick: "Trade chhuo, details dekho.", loading: "Record aa raha hai" },
    dial: { ends: "{price} par forced exit", gone: "{move} gira aur khel khatam", one: "1x par forced exit nahi hota.", bad: "Number likho, jaise 500" },
    pro: { switchLabel: "Price" },
    behind: {
      proof: ["Poori kahani, galtiyon ke saath, About page par hai.", "45 mein se {below} pattern bina soche entry se behtar nahi nikle. Humne sab chhaap diye.", "Hum SEBI mein registered nahi hain aur advice nahi bechte. Yahan sab seekhne ke liye hai."],
      links: ["Hamare baare mein", "Test padho", "Kya galat ho sakta hai"],
    },
    safe: {
      prompt: "Teen nakli message. Har ek ko tap karke block karo.",
      fakes: [
        { from: "Crypto Pattern Support", text: "Hello dear, aap VIP group ke liye select hue ho. Aaj hi YES bhejo." },
        { from: "CP Withdrawal Desk", text: "Aapka profit ready hai. ₹48,000 ke liye OTP bhejo." },
        { from: "Crypto Pattern Official", text: "100% pakka signal. 7 din mein paisa double." },
      ],
      block: "Block karo",
      blocked: "Hum nahi",
      example: "Banaya hua scam",
      all: "Teeno block. Asli wale ke saath bhi yahi karo.",
    },
  },
} satisfies Record<Locale, unknown>;
export type HomeWords = (typeof homeWords)["en"];
