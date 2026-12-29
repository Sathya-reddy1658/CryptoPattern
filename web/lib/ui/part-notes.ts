import type { Text } from "./i18n";

const again = (first: Text, second: Text, third: Text) => [first, second, third];
/** What each labelled part of a drawing is, keyed by its English label. A list is for parts that come more than once. */
const notes: Record<string, Text | Text[]> = {
  High: again(
    { en: "Buyers push price up to here. Then sellers step in and push it back.", hinglish: "Buyers price ko yahan tak le aaye. Phir sellers aaye aur wapas dhakel diya." },
    { en: "Buyers try again, and sellers stop them again. If they stop lower than last time, buyers are getting weaker.", hinglish: "Buyers ne phir koshish ki, sellers ne phir roka. Agar pichhli baar se neeche ruke, to buyers kamzor ho rahe hain." },
    { en: "A third time. Sellers stepped in at every one of these peaks.", hinglish: "Teesri baar. Har choti par sellers aa gaye." },
  ),
  Low: again(
    { en: "Price drops to here, then buyers step in.", hinglish: "Price yahan tak gira, phir buyers aa gaye." },
    { en: "Sellers push again, and buyers catch it again. If they stop higher than last time, sellers are getting weaker.", hinglish: "Sellers ne phir dabaya, buyers ne phir sambhala. Agar pichhli baar se upar ruke, to sellers kamzor ho rahe hain." },
    { en: "A third time. Buyers have turned up here every time so far.", hinglish: "Teesri baar. Ab tak har baar buyers yahan aaye hain." },
  ),
  Breakout: { en: "Buyers push past the line, and the price is still above it when the candle ends. A quick touch does not count.", hinglish: "Buyers line ke paar nikle, aur candle khatam hone par bhi price upar hai. Sirf chhoona nahi ginta." },
  Breakdown: { en: "Sellers push past the line, and the price is still below it when the candle ends. A quick touch does not count.", hinglish: "Sellers line ke paar nikle, aur candle khatam hone par bhi price neeche hai. Sirf chhoona nahi ginta." },
  Pole: { en: "One side rushes in, and the other steps out of the way.", hinglish: "Ek side tezi se ghusti hai, doosri raaste se hat jaati hai." },
  Flag: { en: "The rush stops. Early traders take their profit and few others push hard, so price drifts between two lines.", hinglish: "Bhaag-daud ruki. Pehle aaye log munafa lete hain, baaki zor nahi lagate, isliye price do lines ke beech sarakta hai." },
  Pennant: { en: "The rush stops. Buyers and sellers each push a little less every time, so the two lines close in.", hinglish: "Bhaag-daud ruki. Buyers aur sellers har baar thoda kam zor lagate hain, isliye dono lines paas aati hain." },
  Neckline: { en: "The line both sides are watching. Until a candle ends past it, nothing has been decided.", hinglish: "Is line par dono side ki nazar hai. Jab tak candle iske paar band na ho, kuch tay nahi hua." },
  "Left shoulder": { en: "The first push and the first pullback. Nothing special yet.", hinglish: "Pehla zor aur pehli wapsi. Abhi kuch khaas nahi." },
  Head: { en: "The biggest push of the three. Then price comes all the way back.", hinglish: "Teeno mein sabse bada zor. Phir price poora wapas aata hai." },
  "Right shoulder": { en: "One more push, and it falls short of the biggest one. The side that was winning looks tired.", hinglish: "Ek aur zor, par sabse bade tak nahi pahuncha. Jo jeet raha tha, woh thaka lagta hai." },
  Cup: { en: "The turn is slow and round. No panic, just one side running out of force.", hinglish: "Mod dheere aur gol hai. Ghabrahat nahi, bas ek side ka dum khatam." },
  Handle: { en: "One small step back before the edge. It should be much smaller than the round part.", hinglish: "Kinaare se pehle ek chhota kadam peeche. Yeh gol hisse se bahut chhota hona chahiye." },
  "Slow turn": { en: "No single candle marks the turn. The slope just bends, a little at a time.", hinglish: "Koi ek candle mod nahi dikhati. Dhalaan thodi thodi karke mudti hai." },
  "Almost no body": { en: "The thick part shows start and end. Here they are almost the same price, so there is almost no thick part.", hinglish: "Mota hissa shuru aur aakhir ka price dikhata hai. Yahan dono lagbhag ek hain, isliye mota hissa na ke barabar." },
  "Small body": { en: "The thick part shows start and end. The price ended close to where it started, so it is small.", hinglish: "Mota hissa shuru aur aakhir ka price dikhata hai. Price jahan se chala, uske paas hi ruka, isliye chhota hai." },
  "Long lower wick": { en: "Sellers dragged the price far down. Buyers brought it back before the candle ended. The line is all that is left.", hinglish: "Sellers price ko door neeche le gaye. Candle khatam hone se pehle buyers wapas le aaye. Bas line bachi." },
  "Long upper wick": { en: "Buyers pushed the price far up. Sellers knocked it back before the candle ended. The line is all that is left.", hinglish: "Buyers price ko door upar le gaye. Candle khatam hone se pehle sellers ne wapas gira diya. Bas line bachi." },
  "Long wicks both sides": { en: "Both sides had their moment, and both lost it before the candle ended.", hinglish: "Dono side ko mauka mila, aur candle khatam hone se pehle dono ne kho diya." },
  "All body, no wick": { en: "One side pushed from start to finish and gave nothing back. So there are no thin lines.", hinglish: "Shuru se aakhir tak ek hi side haavi rahi, kuch wapas nahi diya. Isliye patli line nahi hai." },
  "Small green candle": { en: "A small win for buyers. It looks like more of the same.", hinglish: "Buyers ki chhoti jeet. Lagta hai wahi chalta rahega." },
  "Red body swallows it": { en: "One red candle is bigger than the green one before it. Sellers took back everything, and more.", hinglish: "Ek red candle pichhli green candle se badi hai. Sellers ne sab wapas liya, aur zyada bhi." },
  "Small red candle": { en: "A small win for sellers. It looks like more of the same.", hinglish: "Sellers ki chhoti jeet. Lagta hai wahi chalta rahega." },
  "Green body swallows it": { en: "One green candle is bigger than the red one before it. Buyers took back everything, and more.", hinglish: "Ek green candle pichhli red candle se badi hai. Buyers ne sab wapas liya, aur zyada bhi." },
  "Big green candle": { en: "Buyers have a big candle, right at the end of a climb.", hinglish: "Chadhai ke aakhir mein buyers ki badi candle." },
  "Small red inside it": { en: "The next candle fits inside the last one. The push has gone quiet.", hinglish: "Agli candle pichhli ke andar samaa gayi. Zor shaant pad gaya." },
  "Big red candle": { en: "Sellers have a big candle, right at the end of a fall.", hinglish: "Girawat ke aakhir mein sellers ki badi candle." },
  "Small green inside it": { en: "The next candle fits inside the last one. The push has gone quiet.", hinglish: "Agli candle pichhli ke andar samaa gayi. Zor shaant pad gaya." },
  "Strong green candle": { en: "Buyers finish the candle well on top.", hinglish: "Buyers ne candle aaram se jeeti." },
  "Closes below the middle": { en: "The next candle ends below the middle of that green one. Over half the gain is gone.", hinglish: "Agli candle us green candle ke aadhe se neeche khatam hui. Aadhe se zyada fayda gaya." },
  "Strong red candle": { en: "Sellers finish the candle well on top.", hinglish: "Sellers ne candle aaram se jeeti." },
  "Closes above the middle": { en: "The next candle ends above the middle of that red one. Over half the loss is back.", hinglish: "Agli candle us red candle ke aadhe se upar khatam hui. Aadhe se zyada nuksaan wapas." },
  "Buyers in charge": { en: "A big green candle. The climb looks healthy.", hinglish: "Badi green candle. Chadhai sehatmand lagti hai." },
  "Sellers in charge": { en: "A big red candle. The fall looks healthy.", hinglish: "Badi red candle. Girawat poore zor par lagti hai." },
  Pause: { en: "A tiny candle. For a moment, nobody is in charge.", hinglish: "Chhoti si candle. Thodi der ke liye koi haavi nahi." },
  "Sellers answer": { en: "A strong red candle takes back much of the first one.", hinglish: "Tagdi red candle ne pehli candle ka bada hissa wapas le liya." },
  "Buyers answer": { en: "A strong green candle wins back much of the first one.", hinglish: "Tagdi green candle ne pehli candle ka bada hissa wapas jeet liya." },
  One: { en: "The first strong candle against the earlier move.", hinglish: "Pehli chaal ke khilaaf pehli tagdi candle." },
  Two: { en: "A second one, and it goes further than the first.", hinglish: "Doosri candle, pehli se aage tak gayi." },
  Three: { en: "Three in a row, each further than the last. Much of the move is already behind you.", hinglish: "Lagataar teen, har ek pichhli se aage. Chaal ka bada hissa nikal chuka hai." },
  "First low": { en: "The price falls to here and turns away.", hinglish: "Price yahan tak gira aur mud gaya." },
  "Same low again": { en: "The next candle stops at almost the same price.", hinglish: "Agli candle lagbhag usi price par ruk gayi." },
  "First high": { en: "The price climbs to here and turns away.", hinglish: "Price yahan tak chadha aur mud gaya." },
  "Same high again": { en: "The next candle stops at almost the same price.", hinglish: "Agli candle lagbhag usi price par ruk gayi." },
};

/** `nth` counts how often this label came before on the same drawing. */
export function partNote(label: string, nth: number): Text | null {
  const note = notes[label];
  return Array.isArray(note) ? note[Math.min(nth, note.length - 1)] : (note ?? null);
}

const say = (en: string, hinglish: string): Text => ({ en, hinglish });
/** The same parts in everyday words. The trading word stays beside them, small. A part that is not here is plain already. */
const plain: Record<string, Text> = {
  High: say("Buyers stop here", "Buyers yahan ruke"),
  Low: say("Sellers stop here", "Sellers yahan ruke"),
  Breakout: say("The price breaks through", "Price paar nikal gaya"),
  Breakdown: say("The price breaks down", "Price neeche toot gaya"),
  Pole: say("One fast run", "Ek tez daud"),
  Flag: say("A short rest", "Thoda aaram"),
  Pennant: say("A rest that gets tighter", "Aaram, jo simatta jaata hai"),
  Neckline: say("The line everyone watches", "Line jis par sabki nazar hai"),
  "Left shoulder": say("The first push", "Pehla zor"),
  Head: say("The biggest push", "Sabse bada zor"),
  "Right shoulder": say("A weaker push", "Kamzor zor"),
  Cup: say("A slow, round turn", "Dheema, gol mod"),
  Handle: say("One small step back", "Ek chhota kadam peeche"),
  "Slow turn": say("It turns slowly", "Dheere dheere mudta hai"),
  "Almost no body": say("It ends where it began", "Jahan se chala, wahin ruka"),
  "Small body": say("The thick part is small", "Mota hissa chhota hai"),
  "Long lower wick": say("A long thin line below", "Neeche lambi patli line"),
  "Long upper wick": say("A long thin line above", "Upar lambi patli line"),
  "Long wicks both sides": say("Long thin lines on both sides", "Dono taraf lambi patli line"),
  "All body, no wick": say("Thick from end to end", "Ek sire se doosre tak mota"),
  "Red body swallows it": say("A red candle covers it", "Red candle ne use dhak liya"),
  "Green body swallows it": say("A green candle covers it", "Green candle ne use dhak liya"),
  "Closes below the middle": say("Over half is taken back", "Aadhe se zyada wapas gaya"),
  "Closes above the middle": say("Over half is won back", "Aadhe se zyada wapas aaya"),
  One: say("The first strong one", "Pehli tagdi candle"),
  Two: say("Then a second", "Phir doosri"),
  Three: say("Then a third", "Phir teesri"),
  "First low": say("It stops falling here", "Yahan girna ruka"),
  "Same low again": say("It stops at the same spot", "Usi jagah phir ruka"),
  "First high": say("It stops climbing here", "Yahan chadhna ruka"),
  "Same high again": say("It stops at the same spot", "Usi jagah phir ruka"),
};
export const partPlain = (label: string): Text | null => plain[label] ?? null;
