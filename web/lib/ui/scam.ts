import type { Text } from "./i18n";

export type ScamKind = "group" | "app" | "expert";

export interface ScamQuestion {
  id: string;
  kinds: ScamKind[];
  /** One "yes" is enough to stop. */
  critical: boolean;
  ask: Text;
  why: Text;
}

export const scamKinds: { id: ScamKind; label: Text }[] = [
  { id: "group", label: { en: "A Telegram or WhatsApp group", hinglish: "Telegram ya WhatsApp group" } },
  { id: "app", label: { en: "An app or website", hinglish: "Koi app ya website" } },
  { id: "expert", label: { en: "An “expert” or mentor", hinglish: "Koi “expert” ya mentor" } },
];

export const scamQuestions: ScamQuestion[] = [
  {
    id: "secret",
    kinds: ["group", "app", "expert"],
    critical: true,
    ask: { en: "Did they ask for your OTP, password, wallet recovery words or screen sharing?", hinglish: "Kya unhone OTP, password, wallet ke recovery words ya screen share maanga?" },
    why: { en: "Anyone with these can empty your account. No honest person needs them.", hinglish: "Yeh mil gaya toh koi bhi account khaali kar sakta hai. Sachche insaan ko iski zaroorat nahi." },
  },
  {
    id: "withdraw",
    kinds: ["group", "app", "expert"],
    critical: true,
    ask: { en: "Must you pay a “tax” or fee before you can withdraw?", hinglish: "Kya paisa nikaalne se pehle “tax” ya fee maang rahe hain?" },
    why: { en: "This is a known last step of the scam: the profit on screen is fake and the fee is the next theft.", hinglish: "Yeh scam ka jaana-maana aakhri step hai: screen wala profit nakli hai, aur fee agli chori." },
  },
  {
    id: "profit",
    kinds: ["group", "app", "expert"],
    critical: true,
    ask: { en: "Do they promise fixed or guaranteed profit?", hinglish: "Kya pakka ya guaranteed profit ka vaada hai?" },
    why: { en: "Nobody can guarantee a crypto price. The promise itself is the warning.", hinglish: "Crypto ka price koi guarantee nahi kar sakta. Vaada hi warning hai." },
  },
  {
    id: "send",
    kinds: ["group", "expert"],
    critical: true,
    ask: { en: "Do they want you to send money or crypto to them so they can trade for you?", hinglish: "Kya bolte hain ki paisa ya crypto humein bhejo, hum trade karenge?" },
    why: { en: "Once it leaves your account you have no control and often no way back.", hinglish: "Ek baar account se nikla toh control gaya, aur aksar wapas nahi aata." },
  },
  {
    id: "link",
    kinds: ["group", "app", "expert"],
    critical: true,
    ask: { en: "Did the app come from a private link or an APK file, not the official store?", hinglish: "Kya app private link ya APK file se aaya, official store se nahi?" },
    why: { en: "The government’s scam warning lists apps from private links as a common sign.", hinglish: "Sarkar ki scam warning mein private link wale apps ek aam nishaani hain." },
  },
  {
    id: "first",
    kinds: ["group", "expert"],
    critical: false,
    ask: { en: "Did they message or add you first?", hinglish: "Kya unhone khud pehle message kiya ya group mein add kiya?" },
    why: { en: "Scammers go looking for people. Real teachers wait to be found.", hinglish: "Scammer log dhoondhta hai. Asli teacher ko log dhoondhte hain." },
  },
  {
    id: "screens",
    kinds: ["group", "expert"],
    critical: false,
    ask: { en: "Is the main proof profit screenshots or happy messages from “members”?", hinglish: "Kya saboot sirf profit screenshots ya “members” ke khush messages hain?" },
    why: { en: "Screenshots take a minute to fake, and members can be the same person.", hinglish: "Screenshot ek minute mein nakli banta hai, aur members ek hi aadmi ho sakta hai." },
  },
  {
    id: "losses",
    kinds: ["group", "expert"],
    critical: false,
    ask: { en: "When you ask to see losing trades, do they avoid it or remove you?", hinglish: "Loss wale trades poochho toh kya baat ghumate hain ya group se nikaal dete hain?" },
    why: { en: "Every real trader has losses. Hiding them is a choice.", hinglish: "Har asli trader ke loss hote hain. Chhupana unka faisla hai." },
  },
  {
    id: "hurry",
    kinds: ["group", "app", "expert"],
    critical: false,
    ask: { en: "Are they rushing you, like “last 5 seats” or “offer ends tonight”?", hinglish: "Kya jaldi macha rahe hain, jaise “last 5 seats” ya “aaj raat tak”?" },
    why: { en: "Hurry is used to stop you from checking.", hinglish: "Jaldi isliye, taaki aap check na karo." },
  },
  {
    id: "company",
    kinds: ["app"],
    critical: false,
    ask: { en: "Is it hard to find the company’s real name, address and support?", hinglish: "Kya company ka asli naam, address aur support milna mushkil hai?" },
    why: { en: "If your money gets stuck you need someone to contact.", hinglish: "Paisa atka toh kisi se baat toh karni padegi." },
  },
  {
    id: "small",
    kinds: ["app"],
    critical: false,
    ask: { en: "Did a small withdrawal fail, or get delayed with excuses?", hinglish: "Kya chhota withdrawal fail hua, ya bahaane banaye gaye?" },
    why: { en: "Blocked withdrawals are one of the clearest signs of a fake platform.", hinglish: "Withdrawal atakna nakli platform ki sabse saaf nishaani mein se ek hai." },
  },
];

export type ScamAnswer = "yes" | "no" | "unsure";
export type ScamVerdict = "stop" | "careful" | "unclear" | "none";

/** There is deliberately no "safe" result. */
export function scamVerdict(kind: ScamKind, answers: Record<string, ScamAnswer>): ScamVerdict {
  const list = scamQuestions.filter((q) => q.kinds.includes(kind));
  const yes = list.filter((q) => answers[q.id] === "yes");
  if (yes.some((q) => q.critical) || yes.length >= 3) return "stop";
  if (yes.length) return "careful";
  return list.some((q) => answers[q.id] !== "no") ? "unclear" : "none";
}
