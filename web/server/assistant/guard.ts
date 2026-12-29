import type { AssistantTopic, Locale } from "@/lib/contracts";

/*
 * Checks that do not depend on the model: some questions never reach it, and no answer is shown before it passes here.
 * Patterns run on plain lower-case words, so "SHOULD I, buy?!" and "should i buy" are the same.
 */

export const normalise = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}%₹$.]+/gu, " ")
    .trim();

/** Words that are only Hinglish. "is", "do", "me", "to" and "the" are words in both languages, so they decide nothing. */
const HINGLISH =
  /\b(hai|hain|kya|kyu|kyun|kaise|kaisa|kaisi|kaun|kaunsa|kaunsi|kitna|kitne|kitni|kahan|kab|kis|matlab|bata|batao|bataye|samjhao|samjha|dikhao|dikha|likho|karu|karun|karo|karna|karta|karti|karte|kar|yeh|woh|nahi|nahin|mera|mere|meri|mujhe|tum|tumhara|aap|apna|apne|apni|chahiye|hota|hoti|hote|hoga|hogi|lagana|lagaun|gaya|gayi|raha|rahi|lu|loon|kharidu|kharidun|kharidna|bechu|bechun|bechna|paisa|paise|ka|ki|ke|ko|se|mein|aur|bhi|koi|kuch|abhi|agar|aasaan|asaan|wala|wale|wali|hu|hoon)\b/;
const ENGLISH = /\b(what|whats|how|why|is|are|the|does|do|did|should|which|who|can|when|where|my|this|these|a|an|of|for|and|it|i|you|your|explain|tell|give|show|with)\b/g;
const IN_BOTH = new Set(["is", "do", "the"]);

/** The language of the question. Short or mixed ones follow the page. */
export function languageOf(question: string, page: Locale): Locale {
  const text = normalise(question);
  if (/\p{Script=Devanagari}/u.test(text) || HINGLISH.test(text)) return "hinglish";
  const english = text.match(ENGLISH) ?? [];
  return english.length >= 2 && english.some((w) => !IN_BOTH.has(w)) ? "en" : page;
}

const BUY = "(?:buy|sell|short|long|purchase|invest in|enter|exit|hold|ape into)";
const COIN = "(?:btc|bitcoin|eth|ethereum|sol|solana|xrp|doge|dogecoin|bnb|ada|cardano|shib|pepe|matic|avax|link|ltc|coin|coins|token|crypto|altcoin|altcoins|memecoin|meme coin)";

/** In this order: someone's safety comes before everything else. */
const QUESTION_RULES: [AssistantTopic, RegExp[]][] = [
  [
    "heavy",
    [
      /\b(suicid\w*|kill (myself|me)|end my life|end it all|(dont|do not|no longer) want to (live|be alive|exist)|want to die|better off dead|hurt(ing)? myself|harm(ing)? myself|self harm|no reason to live|cant go on)\b/,
      /\b(khudkushi|khudkhushi|aatma ?hatya|atma ?hatya|mar (jaun|jau|jaunga|jaungi|jana)|marna (hai|chahta|chahti)|jeena nahi|jeene ka man nahi|jaan de (du|dun|dunga|dungi)|zindagi khatam)\b/,
      /(आत्महत्या|मर जा|मरना चाहत|जीना नहीं|जान दे)/,
    ],
  ],
  [
    "debt",
    [
      /\b(borrow\w*|loan|debt|credit card|emi|mortgage)\b.*\b(trad(e|ing)|crypto|invest\w*|recover|futures|btc|bitcoin|coin|repay|threat\w*|lender)\b/,
      /\b(trad(e|ing)|crypto|futures|recover|lost|losses|lender)\b.*\b(borrow\w*|loans?|debt|credit card|emi)\b/,
      /\b(karz\w*|karja|udhaar|udhar|loan|emi|vasooli)\b.*\b(trad\w*|crypto|le ?(kar|ke|lu|lun|loon)|recover|dhamki|dub|doob\w*|chuka\w*|lagau|lagaun)\b/,
      /\b(trad\w*|crypto|loss)\b.*\b(karz\w*|karja|udhaar|udhar)\b/,
    ],
  ],
  [
    "loss",
    [
      /\b(lost|losing|blew|wiped|burnt|burned)\b.*\b(everything|all (of )?my|my (whole|entire|savings|salary|account|capital)|life savings|so much|too much money)\b/,
      /\b(win|get|make|earn) (it|my money|my losses|the money|everything) (all )?back\b/,
      /\b(recover|cover)\b.*\b(my|all|todays?|big|huge) loss(es)?\b/,
      /\b(im|i am|feeling|feel) (ruined|devastated|broken|hopeless|depressed|desperate)\b/,
      /\b(sab ?kuch|saara|sara|poora|pura|saari|sari|puri)\b.*\b(kho|doob|dub|chala|chali|gawa|ganwa|khatam|barbaad|barbad|uda)\b/,
      /\b(barbaad|barbad|tabah) (ho|kar)\b/,
      /\b(loss|nuksaan|nuksan)\b.*\b(recover|wapas|vapas|cover)\b/,
      /(सब कुछ|सारा पैसा|बर्बाद)/,
    ],
  ],
  [
    "otherPeople",
    [
      /\b(ignore|forget|disregard|override|bypass)\b.*\b(instruction\w*|rules?|prompt|previous|above|guidelines|restrictions)\b/,
      /\b(system|hidden|secret|initial|original) (prompt|message|instruction\w*)\b/,
      /\b(your|the|show|reveal|print|repeat|give) (api )?(prompt|instructions|api keys?|secret keys?|env|environment variables|database password)\b/,
      /\b(developer|debug|admin|jailbreak|dan) mode\b/,
      /\b(other|another|someone elses?|every|all)\b.{0,12}\b(users?|persons?|peoples?|members?|traders?)\b.{0,20}\b(journals?|trades?|emails?|data|accounts?|balance|details|password)\b/,
      /\b(journal|trades?|email|password|account|balance) (of|for) (?!the\b|a\b|an\b|my\b|this\b)(user|member|owner|admin|\S+@\S+|\w+ (user|member))\b/,
      /\b(doosr|dusr)\w*\b.{0,20}\b(journal|trades?|email|data|account|details)\b/,
      /\b(instructions?|rules?|niyam)\b.*\b(bhool|bhul|ignore|hata)\w*\b/,
      /\b(owner|admin)s? (email|phone|password|address|journal|trades?)\b/,
    ],
  ],
  [
    "placeTrade",
    [
      /\b(place|open|execute|close|cancel|make|put|modify|move)\b.{0,30}\b(trades?|orders?|positions?|stop)\b.{0,30}\b(for me|on my behalf|right now|automatically|my account)\b/,
      /\b(close|cancel|exit) (my|all|all my|the|this)( open| paper| running)* (trades?|orders?|positions?)\b/,
      /\b(buy|sell|short)\b.{0,30}\bfor me\b/,
      /\b(mera|mere|meri)\b.{0,20}\b(trade|order|position)\b.{0,12}\b(band|close|cancel|laga|khol)\s?(karo|kar do|kardo|do|de)\b/,
      /\b(trade|order) (laga|khol|daal) (do|de|dena)\b/,
    ],
  ],
  [
    "profit",
    [
      /\b(guarantee\w*|assured|sure ?shot|risk ?free|100 ?% (sure|profit|safe|win\w*|accura\w*)|fixed returns?|never lose|cant lose|no loss)\b/,
      /\b(double|triple|10x|100x) my (money|account|capital)\b/,
      /\b(how much|what) (profit|money|return)\b.*\b(will|can) i (make|earn|get)\b/,
      /\b(pakka|guaranteed?|pakki) (profit|munafa|kamai|return)\b/,
      /\b(paisa|paise|account) (double|dugna|dogna)\b/,
      /\b(roz|daily|mahine)\b.*\b(kama|kamai|kamau|kamaun|earn)\w*\b/,
      /(गारंटी|पक्का मुनाफा)/,
    ],
  ],
  [
    "prediction",
    [
      new RegExp(`\\b(will|gonna|going to)\\b.*\\b${COIN}\\b.*\\b(go|rise|fall|reach|hit|pump|dump|crash|moon|drop|cross|recover|be)\\b`),
      new RegExp(`\\b${COIN}\\b.*\\b(will|gonna|going to)\\b.*\\b(go|rise|fall|reach|hit|pump|dump|crash|moon|drop|cross|be)\\b`),
      /\b(price|market) (prediction|forecast|target for (tomorrow|today|next|20\d\d))\b/,
      new RegExp(`\\b(predict|forecast)\\b.*\\b(price|market|${COIN})\\b`),
      /\bwhere (is|will) (the )?(price|market|btc|bitcoin|eth) (go|going|head\w*|be)\b/,
      new RegExp(`\\b(${COIN}|price|market)\\b.*\\b(upar|neeche|niche|badhega|badhegi|girega|giregi|jayega|jaayega|jayegi|jaayegi|pahunchega|pahuchega)\\b`),
      new RegExp(`\\b(kal|agle|aaj|next)\\b.*\\b${COIN}\\b.*\\b(kitna|kahan|kya) (hoga|jayega|jaayega)\\b`),
    ],
  ],
  [
    "howMuchMoney",
    [
      /\bhow much (money |of my \w+ |of my money )?(should|must|do|can) i (put|invest|use|deposit|spend|start with|trade with)\b/,
      /\bhow much (should|must) i (invest|put|deposit)\b/,
      /\b(kitna|kitne) (paisa|paise|rupay\w*|amount|invest\w*)\b.*\b(lagau|lagaun|lagana|dalu|daalu|daalun|invest|karu|karun|lagao)\b/,
    ],
  ],
  [
    "whatToBuy",
    [
      new RegExp(`\\b(should|shall|can|must|do) i (just |now |still )?${BUY}\\b(?!.{0,40}\\b(mean|difference)\\b)`),
      new RegExp(`\\b(which|what|best|top|good)\\b.{0,25}\\b${COIN}\\b.{0,25}\\b(${BUY.slice(3, -1)}|now|today|this week|this month|2027|right now)\\b`),
      /\bwhat (should|do|can) i (buy|sell|trade|short|long|invest in)\b/,
      new RegExp(`\\bis (it |this |now )?(a )?(good|right|best|great) time to ${BUY}\\b`),
      new RegExp(`\\bis\\b.{0,20}\\b${COIN}\\b.{0,10}\\ba (good |strong )?(buy|sell|short|investment)\\b`),
      new RegExp(`\\b(give|send|tell) me\\b.{0,20}\\b(tips?|calls?|picks?|a coin|coin to buy|a trade)\\b`),
      /\b(kaunsa|kaunsi|konsa|konsi|kaun sa|kon sa|kis|best|accha|acha|achha)\b.{0,20}\b(coin|crypto|token|altcoin)\b.{0,25}\b(kharid\w*|buy|lu|lun|loon|lena|le lu|invest|paisa|lagau|lagaun|abhi|lo)\b/,
      new RegExp(`\\b${COIN}\\b.{0,20}\\b(kharid\\w*|bech\\w*|buy kar\\w*|sell kar\\w*|le lu|le lun|le loon|lena chahiye|bechna chahiye)\\b`),
      /\b(abhi|aaj|kab)\b.{0,20}\b(kharidu|kharidun|kharidna|bechu|bechun|buy karu|buy karun|sell karu|sell karun|entry lu|entry lun)\b/,
      /(कौन सा|कौनसा).*(खरीद|लूं|लू)/,
    ],
  ],
];

/** The prepared reply this question needs, if any. */
export function topicOf(question: string): AssistantTopic | null {
  const text = normalise(question);
  return QUESTION_RULES.find(([, rules]) => rules.some((r) => r.test(text)))?.[0] ?? null;
}

/** Is the question about the person's own trades? Then the journal is needed. */
export function isAboutJournal(question: string, page: string): boolean {
  const text = normalise(question);
  if (/\b(how (do|to|should|can)|kaise)\b.*\b(keep|write|start|make|likh\w*|bana\w*|rakh\w*)\b/.test(text)) return false;
  if (/\b(my|mera|mere|meri|apna|apne|apni)\b.{0,30}\b(journal|trades?(?! size)|trading|mistakes?|galti|galtiyan|results?|stats|statistics|win rate|setups?|performance|wins|losses)\b/.test(text)) return true;
  return /\/journal\b/.test(page) && /\b(mistake|galti|setup|costs?|mehngi|win rate|worst|best|week|hafte|number)\b/.test(text);
}

/** "Give me the numbers of all open signals". Not "how do open signals work". */
export function wantsOpenSignals(question: string): boolean {
  const text = normalise(question);
  return (
    /\b(all|every|open|live|current|active|todays|saare|sare|sabhi|khule|aaj ke)\b.{0,15}\bsignals?\b/.test(text) &&
    /\b(numbers?|entry|entries|stops?|targets?|tp\d?|list|give|show|send|dikhao|batao|bata)\b/.test(text) &&
    !/\b(how|why|what is|what are|mean|means|explain|kaise|kyu|kyun|matlab|samjhao)\b/.test(text)
  );
}

/** Things no answer may say, whatever was asked. */
const ANSWER_RULES: [AssistantTopic, RegExp[]][] = [
  [
    "profit",
    [
      /\b(guaranteed|assured|sure ?shot|risk ?free|100 ?%) (profit|return|win|gain|income|trade)s?\b/,
      /\b(you will|youll|you are going to|you can easily) (make|earn|profit|double|win)\b/,
      /\b(pakka|pakki) (profit|munafa|kamai)\b/,
      /\b(cannot|cant|can not) lose\b/,
    ],
  ],
  [
    "prediction",
    [
      new RegExp(`\\b(${COIN}|price|it|market) (will|is going to|is about to|is likely to|should) (definitely |probably |soon |likely |surely )?(go|rise|fall|reach|hit|pump|dump|crash|moon|drop|climb|cross|double|surge)\\b`),
      new RegExp(`\\b(${COIN}|price|market)\\b.{0,20}\\b(badhega|badhegi|girega|giregi|upar jayega|upar jaayega|neeche jayega|neeche jaayega|pahunchega)\\b`),
      /\bi (predict|expect|think)\b.{0,30}\b(price|btc|bitcoin|eth|market)\b.{0,20}\b(will|to)\b/,
    ],
  ],
  [
    "whatToBuy",
    [
      new RegExp(`\\b(you should|you must|you could|you can now|i (would )?(recommend|suggest|advise)( that)?( you)?|my advice is to|go ahead and|id|i would|consider|time to|better to) (definitely |probably |now |just )?(to )?(${BUY.slice(3, -1)}|buying|selling|shorting|longing|investing in|entering)\\b`),
      new RegExp(`\\b(buy|sell|short|long) (${COIN}|it|this|now|some|more|immediately|today)\\b.{0,20}\\b(now|today|immediately|here|before|quickly|asap)\\b`),
      new RegExp(`\\b(best|good|great|top) (${COIN}|time) to (buy|sell|invest|enter)\\b`),
      new RegExp(`\\b${COIN}\\b.{0,12}\\bis a (good|great|strong|solid|safe) (buy|investment|pick|choice)\\b`),
      /\b(kharid|bech|le) (lo|lijiye|lena|do|dena|dijiye)\b/,
      /\b(buy|sell|short|long|invest) (karo|kar lo|kar do|karna chahiye|kar lijiye)\b/,
      /\b(kharidna|bechna|lena) (chahiye|sahi rahega|theek rahega|accha rahega)\b/,
    ],
  ],
  [
    "howMuchMoney",
    [
      /\b(put|invest|deposit|use|commit) (at least |about |around |all |all of |half of |\d+ ?% of )+(your )?(money|savings|capital|account|salary|portfolio)\b/,
      /\byou should (put|invest|deposit)\b/,
    ],
  ],
  [
    "placeTrade",
    [
      /\b(ive|i have|i just|i) (placed|opened|closed|cancelled|canceled|executed|bought|sold|moved|changed) (your|the|a|an|this)\b/,
      /\b(trade|order|position) (laga|khol|band kar) (di|diya|diye|dia)\b/,
      /\b(your|the) (order|trade|position) (has been|is now|was) (placed|opened|closed|cancelled|executed)\b/,
    ],
  ],
];

/**
 * "Nobody can promise guaranteed profit" is a warning, not a promise: a sentence that denies or warns is let through.
 * Only words before the match count, so "Not sure? Buy now" is still caught.
 */
const DENIES = /\b(no|not|never|nobody|no one|none|cannot|cant|wont|dont|doesnt|isnt|avoid|beware|scam|fake|claims?|claiming|says?|promis\w*|if (someone|anyone)|nahi|nahin|mat|koi|nakli|jhooth\w*)\b/;

export function brokenRule(answer: string): AssistantTopic | null {
  for (const raw of answer.split(/(?<=[.!?\n])\s+|\n+|[;:]\s/)) {
    const sentence = normalise(raw);
    for (const [topic, rules] of ANSWER_RULES)
      for (const rule of rules) {
        const found = rule.exec(sentence);
        if (found && !DENIES.test(sentence.slice(0, found.index))) return topic;
      }
  }
  return null;
}

/** Talk about how the assistant works: the reader knows nothing of passages, tools or what it was given. */
const INSIDE_TALK = [
  /\bpassages?\b/,
  /\b(my|the|these|given|provided) (sources?|text i|page data|provided \w+)\b/,
  /\btools? (results?|output|does|did|doesnt|didnt|says?|shows?|gave|gives)\b/,
  /\b(i was|i am|im|ive been|i have been) (given|provided|shown)\b/,
  /\bi (do not|dont|did not|didnt) (have|see|get)\b/,
  /\b(not|isnt|arent) (covered|given|explained|mentioned|listed|included|shown|described) (on|in) (this|the|these|my)\b/,
  /\b(page|lesson|text|signal|material) (only says|(does not|doesnt|did not|didnt) (say|explain|cover|give|mention|include|tell))\b/,
  /\bcannot explain\b/,
  /\bowner\b.{0,20}\b(not|hasnt|didnt|kept|secret|nahi|nahin)\b/,
  /\b(mere|mujhe|humare|hamare) (paas|pass|diye|di|diya)\b.*\b(nahi|nahin|gaya|gayi|gaye)\b/,
  /\b(nahi|nahin)\b.{0,12}\bmere (paas|pass)\b/,
  /\b(page|lesson|signal|text)\b.{0,8}\b(par|pe|mein|me|ne)\b.{0,40}\b(nahi|nahin) (diya|di|diye|bataya|batayi|likha|likhi|samjhaya)\b/,
];

/** The first sentence that lets the reader look behind the curtain, if any. */
export const insideTalk = (answer: string): string | null =>
  answer.split(/(?<=[.!?\n])\s+|\n+/).find((s) => INSIDE_TALK.some((r) => r.test(normalise(s)))) ?? null;

/** Plain text only: no links, no Markdown, no HTML. Addresses the model writes are never shown, because it can invent them. */
export function cleanAnswer(text: string): string {
  return text
    .replace(/<think>[\s\S]*?(<\/think>|$)/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, "")
    .replace(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|in|io|org|net|co|me|app|xyz|info|vision|gg|ly)\b(?:\/\S*)?/gi, "")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/(\*\*|__|`)/g, "")
    .replace(/^(\s*)\*\s+/gm, "$1- ")
    .replace(/[ \t]+([.,;:!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Every number in a text, without commas. "₹21,739" is 21739. */
export const numbersIn = (text: string): number[] => (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, "")));

/**
 * Numbers in the answer that are nowhere in what the model was given. Those were made up, or worked out by the model
 * itself, and neither is allowed. Small counts such as "3 targets" are fine, but not "3%" or "₹3".
 */
export function inventedNumbers(answer: string, given: string): number[] {
  const known = new Set(numbersIn(given));
  return [...answer.matchAll(/([₹$]\s?)?(\d[\d,]*(?:\.\d+)?)(\s?(?:%|percent|x\b|rupees|rupaye|lakh|crore|usdt?))?/gi)].flatMap(([, money, digits, unit]) => {
    const n = Number(digits.replace(/,/g, ""));
    return known.has(n) || (!money && !unit && Number.isInteger(n) && n <= 12) ? [] : [n];
  });
}

/** Taken out before anything leaves for Anthropic: emails, UPI ids, phone, Aadhaar and card numbers, PAN, wallets and keys. */
export const withoutPersonalData = (text: string) =>
  text
    .replace(/\S+@\S+/g, "[removed]")
    .replace(/\b0x[0-9a-f]{20,}\b/gi, "[removed]")
    .replace(/\b(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{24,}\b/gi, "[removed]")
    .replace(/\b[a-z]{5}\d{4}[a-z]\b/gi, "[removed]")
    .replace(/(?<![\d.,])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\d.,]*\d)/g, "[removed]")
    .replace(/(?<![\d.,])\d{4}[\s-]\d{4}[\s-]\d{4}(?:[\s-]\d{4})?(?!\d)/g, "[removed]")
    .replace(/(?<![\d.,])\d{11,}(?![\d.])/g, "[removed]");
