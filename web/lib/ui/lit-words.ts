/** The one word of a headline that is set in the serif italic. Only headlines whose last word is not the right one stand here. */
const CHOSEN: Record<string, string> = {
  "This is how signals look.": "signals",
  "The board, with nothing covered up.": "nothing",
  "A trader, not a logo.": "trader",
  "Three things we will never do.": "never",
  "The next candle opens either way.": "opens",
  "See which habit costs you money": "habit",
  "See every signal, not just a few.": "every",
  "Trade a day that already happened": "already",
  "When you should not pay for PRO": "not",
  "Get one email when it opens": "one",
  "Try to cheat it": "cheat",
  "What do you want to know?": "know",
  "Where do I get wiped out?": "wiped",
  "How much should I put in?": "much",
  "What does the tax look like?": "tax",
  "This page is not here": "not",
  "Where to get in. When to get out.": "out",
  "Stop anywhere. Carry on from there.": "anywhere",
  "Signal aise dikhte hain.": "Signal",
  "45 pattern. Ghumao. Khol ke dekho.": "Ghumao",
  "Poora board, kuch dhaka hua nahi.": "Poora",
  "Ek trader, koi logo nahi.": "trader",
  "Teen kaam hum kabhi nahi karenge.": "kabhi",
  "Agli candle to khulegi hi.": "khulegi",
  "Scroll karo. Steering tumhare haath mein.": "Steering",
  "Dekho kaunsi aadat aapka paisa kha rahi hai": "aadat",
  "Saare signal dekho, sirf thode nahi.": "Saare",
  "Beete hue din par trade karo": "Beete",
  "PRO ke paise kab nahi dene chahiye": "nahi",
  "Khulte hi ek email paao": "ek",
  "Har trade. Dard dene wale bhi.": "Dard",
  "Ginti kaise hoti hai": "Ginti",
  "Isse chakma dekar dikhao": "chakma",
  "Crypto paper trading kya hai?": "paper",
  "Kya jaanna hai?": "jaanna",
  "Kahan saaf ho jaunga?": "saaf",
  "Tax kitna banega?": "Tax",
  "Yeh page yahan nahi hai": "nahi",
  // Academy titles
  "\"Coin kya hai?\" se apni playbook tak.": "playbook",
  "Aise baat karo jaise saalon se yahan ho": "saalon",
  "Haath kya aaya": "Haath",
  "Ek order aur price hil gaya": "hil",
  "Gir kitna sakta hai?": "Gir",
  "Coin tumhare hain. Par rakhe kiske paas hain?": "kiske",
  "Stop laga tha, phir bhi nahi bacha": "nahi",
  "Loan jo account kha gaya": "kha",
  "Market upar hai ya bas lag raha hai?": "upar",
  "Kitna waqt kaunsa haal rehta hai?": "haal",
  "Woh deri jo koi nahi batata": "deri",
  "Ek line jo chart ka shor kam kar de": "shor",
  "Cross kitni baar jhooth bolta hai?": "jhooth",
  "Har target par kya hota hai?": "target",
  "Teen aadat jo accha trade bigaad deti hain": "bigaad",
  "Lagataar loss sabko aate hain": "sabko",
  "Formula kahan dhokha de sakta hai": "dhokha",
  "Aisa kitni baar hota hai?": "kitni",
  "Woh das minute jo account kha jaate hain": "kha",
  "Lagataar loss dimaag se khelta hai": "dimaag",
  "Minute 1: trade wahi hai ya badal gaya?": "badal",
  "Minute 2: wajah dikh rahi hai?": "wajah",
  "Paanch tarah se khatam hoga": "khatam",
  "Jab gadbad hoti hai": "gadbad",
  "Aaram: trend ne saans li": "saans",
  "Score kya raha?": "Score",
  "Stop kahan jama hote hain?": "jama",
  "Do kaam jo yeh sach mein karte hain": "sach",
  "Paanch altcoin, daav ek hi": "daav",
  "To kaam kya aata hai?": "kaam",
  "Sabse badi candle ne pehle khatkhataya tha": "khatkhataya",
  "Stop kya nahi kar sakta": "nahi",
  "Woh hisaab jo sab bhool jaate hain": "bhool",
  "Line 5 sab bhool jaate hain": "bhool",
  "Paper kya nahi sikha sakta": "nahi",
  "Woh trade jo tumse kiraya leta hai": "kiraya",
  "Naya paisa aa raha hai, ya log bhaag rahe hain?": "bhaag",
  "Woh badi si buy wall gayab ho sakti hai": "gayab",
  "A clean setup to start with": "clean",
  "Boredom is a feeling too": "Boredom",
};
/** Small words that carry no meaning of their own. */
const SMALL = new Set("hai hain ho karo karna hua hue hi bhi ka ki ke ko se mein par pe na the a an it is are do in out up to of there here you".split(" "));
const MONEY_OR_NUMBER = /[\d₹$%]/;

/** Puts stars round the chosen word, with the full stop that follows it. The stars never reach the page: Lit takes them away. */
export function litLines(text: string): string[] {
  const lines = text.split(/(?<=[.!?])\s+/);
  // A title of one word stays whole in the wide cut.
  if (text.includes("*") || !/\s/.test(text.trim())) return lines;
  const words = text.split(/\s+/).map((w) => w.replace(/^[("“]+|[.,!?:;)"”]+$/g, ""));
  // Without a choice it is the last word. A number or an amount of money is never the one.
  const word = CHOSEN[text] ?? words.findLast((w) => w.length > 1 && !MONEY_OR_NUMBER.test(w) && !SMALL.has(w.toLowerCase()));
  if (!word) return lines;
  const at = lines.findLastIndex((l) => l.split(/\s+/).some((w) => w.replace(/^[("“]+|[.,!?:;)"”]+$/g, "") === word));
  return lines.map((l, i) => {
    if (i !== at) return l;
    const parts = l.split(/(\s+)/);
    const n = parts.findLastIndex((w) => w.replace(/^[("“]+|[.,!?:;)"”]+$/g, "") === word);
    parts[n] = `*${parts[n]}*`;
    return parts.join("");
  });
}
