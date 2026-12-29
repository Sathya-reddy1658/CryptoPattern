import type { Text } from "./i18n";

export const QUIZ_ID = "trader-type-v1";

export type TraderType = "fresh" | "reel" | "fomo" | "pandit";

export interface TraderInfo {
  name: Text;
  line: Text;
  body: Text;
  /** First lesson to try. The content session must keep these slugs, or change them here. */
  lesson: string;
  kolamSeed: number;
}

export const traderTypes: Record<TraderType, TraderInfo> = {
  fresh: {
    name: { en: "Fresh Slate", hinglish: "Naya Khiladi" },
    line: { en: "Knows how little anyone knows. Rare skill.", hinglish: "Pata hai ki kuch nahi pata. Yeh bhi ek talent hai." },
    body: {
      en: "You have no bad habits to unlearn yet. Start with one candle, then play ten rounds before you even think of money.",
      hinglish: "Abhi koi galat aadat nahi hai, yeh acchi baat hai. Ek candle se shuru karo, phir das round khelo. Paise ki baat baad mein.",
    },
    lesson: "what-is-a-candle",
    kolamSeed: 4,
  },
  reel: {
    name: { en: "Reel Scholar", hinglish: "Reel Gyaani" },
    line: { en: "Watched 400 reels. Tested zero.", hinglish: "400 reels dekhi. Test ek bhi nahi kiya." },
    body: {
      en: "You know the words. Now check which ones hold up on a real chart. Start with how a candle is built, then see how often patterns fail.",
      hinglish: "Naam sab yaad hain. Ab asli chart par dekho kaunsa chalta hai. Pehle candle samjho, phir dekho pattern kitni baar fail hota hai.",
    },
    lesson: "why-patterns-fail",
    kolamSeed: 9,
  },
  fomo: {
    name: { en: "FOMO Express", hinglish: "FOMO Express" },
    line: { en: "Always boards after the train has left.", hinglish: "Train nikalne ke baad hi chadhta hai." },
    body: {
      en: "Friends, groups and green candles make you hurry. Learn stop-loss first. It is the brake this train is missing.",
      hinglish: "Dost, group aur hari candle dekhte hi jaldi lag jaati hai. Pehle stop-loss seekho. Is train mein wahi brake missing hai.",
    },
    lesson: "stop-loss-basics",
    kolamSeed: 15,
  },
  pandit: {
    name: { en: "Chart Pandit", hinglish: "Chart Pandit" },
    line: { en: "Seven lines on the chart. Eighth one loading.", hinglish: "Chart par saat line. Aathvi aa rahi hai." },
    body: {
      en: "You have spent real time on charts. The next jump is not another indicator, it is position size and knowing what leverage does.",
      hinglish: "Aapne chart par time diya hai. Agla step naya indicator nahi, position size aur leverage ki samajh hai.",
    },
    lesson: "what-is-leverage",
    kolamSeed: 21,
  },
};

export interface QuizQuestion {
  id: string;
  ask: Text;
  options: { id: string; label: Text; points: Partial<Record<TraderType, number>> }[];
}

/** Never asks what someone owns, how much money they have or what they plan to buy. */
export const quizQuestions: QuizQuestion[] = [
  {
    id: "time",
    ask: { en: "How long have you been around crypto charts?", hinglish: "Crypto charts se kitni purani dosti hai?" },
    options: [
      { id: "never", label: { en: "We have not met", hinglish: "Abhi mile hi nahi" }, points: { fresh: 5 } },
      { id: "months", label: { en: "A few months", hinglish: "Kuch mahine" }, points: { reel: 2, fomo: 2 } },
      { id: "years", label: { en: "Over a year", hinglish: "Ek saal se zyada" }, points: { pandit: 4 } },
    ],
  },
  {
    id: "friend",
    ask: { en: "A friend says, “This coin is about to fly.” You?", hinglish: "Dost bola, “Bhai yeh coin udne wala hai.” Aap?" },
    options: [
      { id: "rush", label: { en: "Open the app before he finishes", hinglish: "Uski baat khatam hone se pehle app khol diya" }, points: { fomo: 4 } },
      { id: "video", label: { en: "Search for a reel about it", hinglish: "Uspe reel dhoondhunga" }, points: { reel: 3 } },
      { id: "chart", label: { en: "Open the chart first", hinglish: "Pehle chart kholunga" }, points: { pandit: 3 } },
      { id: "what", label: { en: "“What is a coin?”", hinglish: "“Coin matlab?”" }, points: { fresh: 3 } },
    ],
  },
  {
    id: "hammer",
    ask: { en: "What is a hammer?", hinglish: "Hammer kya hota hai?" },
    options: [
      { id: "nail", label: { en: "It hits nails", hinglish: "Keel thokne wala" }, points: { fresh: 3 } },
      { id: "heard", label: { en: "A candle, I saw it in a reel", hinglish: "Candle hai, reel mein dekha tha" }, points: { reel: 4 } },
      { id: "know", label: { en: "A candle with a long lower wick", hinglish: "Lambi neeche wali wick wali candle" }, points: { pandit: 3 } },
    ],
  },
  {
    id: "stop",
    ask: { en: "And your stop-loss?", hinglish: "Aur aapka stop-loss?" },
    options: [
      { id: "what", label: { en: "My what?", hinglish: "Mera kya?" }, points: { fresh: 2, reel: 1 } },
      { id: "moved", label: { en: "I move it when price comes close", hinglish: "Price paas aaye toh khiska deta hoon" }, points: { fomo: 3 } },
      { id: "set", label: { en: "Set before I enter", hinglish: "Entry se pehle set" }, points: { pandit: 3 } },
      { id: "hope", label: { en: "My stop-loss is hope", hinglish: "Umeed hi mera stop-loss hai" }, points: { fomo: 3 } },
    ],
  },
  {
    id: "loss",
    ask: { en: "A trade goes wrong. What next?", hinglish: "Trade ulta gaya. Ab?" },
    options: [
      { id: "double", label: { en: "Double it and win it back", hinglish: "Double karke wapas laaunga" }, points: { fomo: 3 } },
      { id: "watch", label: { en: "Watch “how to recover loss”", hinglish: "“Loss recover kaise kare” dekhunga" }, points: { reel: 3 } },
      { id: "note", label: { en: "Write down why it failed", hinglish: "Likhunga ki kyun fail hua" }, points: { pandit: 3 } },
      { id: "none", label: { en: "I have not traded yet", hinglish: "Abhi trade kiya hi nahi" }, points: { fresh: 3 } },
    ],
  },
];

const order: TraderType[] = ["fresh", "fomo", "reel", "pandit"];

/** Ties go to the type that needs the more basic lesson. */
export function traderFrom(answers: Record<string, string>): TraderType {
  const score: Record<TraderType, number> = { fresh: 0, reel: 0, fomo: 0, pandit: 0 };
  for (const q of quizQuestions) {
    const points = q.options.find((o) => o.id === answers[q.id])?.points ?? {};
    for (const [type, n] of Object.entries(points)) score[type as TraderType] += n;
  }
  return order.reduce((best, type) => (score[type] > score[best] ? type : best), order[0]);
}
